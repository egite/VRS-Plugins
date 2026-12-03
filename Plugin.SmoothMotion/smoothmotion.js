/*
 * Smooth Motion - moves aircraft markers continuously between position reports.
 *
 * Markers are shown roughly one report behind: each aircraft is played back between
 * positions that have actually been received, so nothing is predicted and an icon
 * never overshoots. When playback reaches the newest report the icon stops until
 * another one arrives. VRS removing a marker (stale / out of range) ends playback.
 */
(function(root) {
    'use strict';

    var VRS = root.VRS;
    if(!VRS || !VRS.AircraftPlotter) return;
    var proto = VRS.AircraftPlotter.prototype;
    if(proto._smoothMotionInstalled) return;
    proto._smoothMotionInstalled = true;

    var config = { enabled: true, maxLagSeconds: 5, framesPerSecond: 30 };

    var RESET_GAP_MS = 60000;       // A gap this long between reports starts afresh
    var MAX_SPEED_MPS = 1500;       // Anything implying more than this is a position jump
    var MIN_JUMP_METRES = 2000;
    var FOLLOW_IDLE_MS = 600;       // How long after a follow pan its 'idle' event may arrive
    var MAX_TRAIL_POINTS = 12;
    var METRES_PER_DEGREE = 111320;

    var tracked = {};               // Playback state of every plotted aircraft, by our own key
    var nextKey = 1;
    var clockOffset = null;         // Server ticks (ms) minus local time (ms)
    var clockUpdated = 0;
    var lastFollowPan = 0;
    var lastIdleZoom = null;
    var lastFrame = 0;

    function now() {
        return root.performance && root.performance.now ? root.performance.now() : new Date().getTime();
    }

    function wrapLng(delta) {
        return delta > 180 ? delta - 360 : delta < -180 ? delta + 360 : delta;
    }

    // Offset of b from a in metres, east (x) and north (y)
    function offsetMetres(a, b) {
        return {
            x: wrapLng(b.lng - a.lng) * METRES_PER_DEGREE * Math.cos(a.lat * Math.PI / 180),
            y: (b.lat - a.lat) * METRES_PER_DEGREE
        };
    }

    function length(v) {
        return Math.sqrt(v.x * v.x + v.y * v.y);
    }

    // The direction of travel at a sample, scaled to the length of the leg. Falls back to the
    // straight line when there is no track or it disagrees badly with the movement (e.g. pushback).
    function tangent(heading, chord, distance) {
        if(typeof heading !== 'number' || isNaN(heading) || !distance) return chord;
        var rad = heading * Math.PI / 180;
        var result = { x: Math.sin(rad) * distance, y: Math.cos(rad) * distance };
        return (result.x * chord.x + result.y * chord.y) / (distance * distance) < 0.5 ? chord : result;
    }

    // Position part way along the leg from a to b, curved to match the track at each end
    function interpolate(a, b, f) {
        var chord = offsetMetres(a, b);
        var distance = length(chord);
        if(!distance) return { lat: b.lat, lng: b.lng };
        var m0 = tangent(a.heading, chord, distance);
        var m1 = tangent(b.heading, chord, distance);
        var f2 = f * f, f3 = f2 * f;
        var h10 = f3 - 2 * f2 + f, h01 = -2 * f3 + 3 * f2, h11 = f3 - f2;
        var x = h10 * m0.x + h01 * chord.x + h11 * m1.x;
        var y = h10 * m0.y + h01 * chord.y + h11 * m1.y;
        var lng = a.lng + x / (METRES_PER_DEGREE * Math.max(0.01, Math.cos(a.lat * Math.PI / 180)));
        return { lat: a.lat + y / METRES_PER_DEGREE, lng: wrapLng(lng) };
    }

    function value(field) {
        return field ? field.val : undefined;
    }

    function readSample(aircraft, time) {
        var position = aircraft.getPosition();
        if(!position) return null;
        var positionTime = value(aircraft.positionTime);
        var age = value(aircraft.positionAgeSeconds);
        var timed = positionTime > 0;
        return {
            t:       timed ? positionTime : time + (clockOffset || 0),
            timed:   timed,
            age:     timed && age >= 0 ? age * 1000 : 0,
            lat:     position.lat,
            lng:     position.lng,
            heading: value(aircraft.heading)
        };
    }

    function updateClock(sample, time) {
        if(!sample.timed) {
            if(clockOffset === null) clockOffset = 0;
            return;
        }
        var offset = sample.t + sample.age - time;
        if(clockOffset === null || Math.abs(offset - clockOffset) > 5000) {
            clockOffset = offset;
            clockUpdated = time;
        } else if(time - clockUpdated > 200) {
            clockOffset += (offset - clockOffset) * 0.1;
            clockUpdated = time;
        }
    }

    function startPlayback(state, sample) {
        state.samples = [ sample ];
        state.playT = sample.t;
        state.delay = null;
        state.position = { lat: sample.lat, lng: sample.lng };
    }

    // Records the aircraft's position if it is a new report
    function addReport(state, time) {
        var sample = readSample(state.details.aircraft, time);
        if(!sample) return;
        var last = state.samples.length ? state.samples[state.samples.length - 1] : null;
        if(!last) {
            updateClock(sample, time);
            startPlayback(state, sample);
            return;
        }

        var moved = sample.lat !== last.lat || sample.lng !== last.lng;
        if(sample.timed ? sample.t === last.t : !moved) return;
        updateClock(sample, time);

        var elapsed = sample.t - last.t;
        var distance = length(offsetMetres(last, sample));
        if(elapsed <= 0 || elapsed > RESET_GAP_MS || (distance > MIN_JUMP_METRES && distance > MAX_SPEED_MPS * elapsed / 1000)) {
            startPlayback(state, sample);
            return;
        }

        // To glide continuously we must be far enough back that the previous report is still
        // being played when the next one arrives. That distance back is 'gap'.
        var gap = Math.min(sample.t + sample.age - last.t, config.maxLagSeconds * 1000);
        if(state.delay === null) {
            state.delay = gap;
            state.lastFrameTime = time;
        } else {
            state.delay = gap > state.delay ? gap : state.delay + (gap - state.delay) * 0.2;
            state.delay = Math.min(state.delay, config.maxLagSeconds * 1000);
        }
        state.samples.push(sample);
        if(state.samples.length > 64) state.samples.shift();
    }

    // Moves the playback point forward and works out where the marker belongs
    function advance(state, time) {
        var samples = state.samples;
        if(!samples.length) return;
        var newest = samples[samples.length - 1];
        var elapsed = Math.max(0, time - (state.lastFrameTime || time));
        state.lastFrameTime = time;

        if(state.playT < newest.t && state.delay !== null) {
            // Run slightly fast or slow to drift towards the wanted distance behind the server
            var wanted = time + clockOffset - state.delay;
            var rate = 1 + Math.max(-0.3, Math.min(0.5, (wanted - state.playT) / 2000));
            state.playT += elapsed * rate;
            state.playT = Math.max(state.playT, newest.t - config.maxLagSeconds * 1000, wanted - config.maxLagSeconds * 1000);
            state.playT = Math.min(state.playT, newest.t);
        }

        while(samples.length > 2 && samples[1].t <= state.playT) samples.shift();

        if(samples.length === 1 || state.playT >= newest.t) {
            state.position = { lat: newest.lat, lng: newest.lng };
            state.direction = null;
        } else {
            var i = 0;
            while(i < samples.length - 2 && samples[i + 1].t <= state.playT) ++i;
            var a = samples[i], b = samples[i + 1];
            var f = Math.max(0, Math.min(1, (state.playT - a.t) / (b.t - a.t)));
            state.position = interpolate(a, b, f);
            state.direction = offsetMetres(state.position, b);
        }
    }

    function isClustered(plotter) {
        var clusterer = plotter._MapMarkerClusterer;
        if(!clusterer) return false;
        var maxZoom = clusterer.getMaxZoom ? clusterer.getMaxZoom() : null;
        return maxZoom === null || maxZoom === undefined || plotter._Map.getZoom() <= maxZoom;
    }

    // The newest points of a trail, newest first, as VRS drew them
    function captureTrail(state) {
        state.trail = [];
        var lines = state.details.mapPolylines || [];
        for(var l = lines.length - 1; l >= 0 && state.trail.length < MAX_TRAIL_POINTS; --l) {
            var path = lines[l].getPath();
            for(var i = path.length - 1; i >= 0 && state.trail.length < MAX_TRAIL_POINTS; --i) {
                state.trail.push({ line: lines[l], index: i, lat: path[i].lat, lng: path[i].lng, moved: false });
            }
        }
    }

    function setTrailPoint(state, point, position) {
        if((state.details.mapPolylines || []).indexOf(point.line) !== -1) {
            state.plotter._Map.replacePolylinePointAt(point.line, point.index, { lat: position.lat, lng: position.lng });
        }
    }

    // Puts the trail back as VRS drew it, which it must be before VRS updates it
    function restoreTrail(state) {
        for(var i = 0; i < state.trail.length; ++i) {
            if(state.trail[i].moved) setTrailPoint(state, state.trail[i], state.trail[i]);
        }
        state.trail = [];
    }

    // Pulls trail points that are still ahead of the icon back onto it, so the trail ends at the icon
    function drawTrail(state) {
        var direction = state.direction;
        var newest = state.samples[state.samples.length - 1];
        var reach = direction ? length(offsetMetres(state.position, newest)) * 1.5 + 50 : 0;
        var ahead = !!direction;
        for(var i = 0; i < state.trail.length; ++i) {
            var point = state.trail[i];
            if(ahead) {
                var offset = offsetMetres(state.position, point);
                ahead = offset.x * direction.x + offset.y * direction.y > 0 && length(offset) <= reach;
            }
            if(ahead) {
                setTrailPoint(state, point, state.position);
                point.moved = true;
            } else if(point.moved) {
                setTrailPoint(state, point, point);
                point.moved = false;
            }
        }
    }

    // VRS re-centres on the selected aircraft with setCenter, which on Leaflet animates the pan
    function centreMap(plotter, position) {
        var map = plotter._Map;
        var native = map.getNative ? map.getNative() : null;
        if(native && native.dragging && native.dragging.moving && native.dragging.moving()) return;
        if(native && native._animatingZoom) return;
        lastFollowPan = now();
        if(native && root.L && root.L.Map && native instanceof root.L.Map) {
            native.panTo([ position.lat, position.lng ], { animate: false });
        } else {
            map.setCenter(position);
        }
    }

    function isFollowed(state) {
        var plotter = state.plotter;
        return !!(plotter._MovingMap && plotter._GetSelectedAircraft && plotter._GetSelectedAircraft() === state.details.aircraft);
    }

    // Puts everything belonging to an aircraft at its playback position
    function apply(state, force) {
        var details = state.details;
        if(!details.mapMarker || !details.aircraft || !state.position || isClustered(state.plotter)) return;
        var position = state.position;

        if(!force && state.drawn) {
            var map = state.plotter._Map;
            var metresPerPixel = 156543 * Math.cos(position.lat * Math.PI / 180) / Math.pow(2, map.getZoom());
            var distance = length(offsetMetres(state.drawn, position));
            if(!distance || (distance < metresPerPixel * 0.4 && state.direction)) return;
        }
        state.drawn = { lat: position.lat, lng: position.lng };

        details.mapMarker.setPosition(state.drawn);

        // LogoMarkers floats the operator logo on a second marker
        var map2 = state.plotter._Map;
        var icao = value(details.aircraft.icao);
        var logo = icao && map2.getMarker ? map2.getMarker('logo_' + icao) : null;
        if(logo) logo.setPosition(state.drawn);

        drawTrail(state);
        if(isFollowed(state)) centreMap(state.plotter, state.drawn);
    }

    function forEachState(callback) {
        for(var key in tracked) {
            if(tracked.hasOwnProperty(key)) callback(tracked[key]);
        }
    }

    function forget(details) {
        var state = details._smooth;
        if(state) {
            restoreTrail(state);
            delete tracked[state.key];
            delete details._smooth;
        }
    }

    // Called after VRS has drawn an aircraft at its reported position
    function afterRefresh(plotter, details) {
        var state = details._smooth;
        if(!state) {
            state = details._smooth = { key: nextKey++, plotter: plotter, details: details, samples: [], trail: [] };
            tracked[state.key] = state;
        }
        var time = now();
        addReport(state, time);
        advance(state, time);
        captureTrail(state);
        apply(state, true);
    }

    var originalRefreshAircraft = proto.refreshAircraftMarker;
    proto.refreshAircraftMarker = function(aircraft) {
        var details = aircraft && this._PlottedDetail ? this._PlottedDetail[aircraft.id] : null;
        if(details && details._smooth) restoreTrail(details._smooth);

        var result = originalRefreshAircraft.apply(this, arguments);

        details = aircraft && this._PlottedDetail ? this._PlottedDetail[aircraft.id] : null;
        if(details) {
            if(config.enabled) afterRefresh(this, details);
            else forget(details);
        }
        return result;
    };

    var originalRefreshAll = proto.refreshMarkers;
    proto.refreshMarkers = function(newAircraft, oldAircraft) {
        // The map goes 'idle' after each of our follow pans. VRS would redraw every marker each
        // time, so ignore those unless the zoom has changed.
        if(arguments.length === 2 && !newAircraft && !oldAircraft) {
            var zoom = this._Map.getZoom();
            if(zoom === lastIdleZoom && lastFollowPan && now() - lastFollowPan < FOLLOW_IDLE_MS) return undefined;
            lastIdleZoom = zoom;
        }
        var result = originalRefreshAll.apply(this, arguments);
        // Again once every wrapper has run, so that markers added by other plugins are moved too
        var plotter = this;
        forEachState(function(state) {
            if(state.plotter === plotter) apply(state, true);
        });
        return result;
    };

    var originalRemoveDetails = proto.removeDetails;
    proto.removeDetails = function(details) {
        if(details) forget(details);
        return originalRemoveDetails.apply(this, arguments);
    };

    var originalMoveMap = proto.moveMapToAircraft;
    proto.moveMapToAircraft = function(aircraft) {
        var details = aircraft && this._PlottedDetail ? this._PlottedDetail[aircraft.id] : null;
        if(this._MovingMap && details && details._smooth && details._smooth.position && !isClustered(this)) {
            centreMap(this, details._smooth.position);
            return undefined;
        }
        return originalMoveMap.apply(this, arguments);
    };

    function frame() {
        root.requestAnimationFrame(frame);
        var time = now();
        if(!config.enabled || time - lastFrame < 1000 / config.framesPerSecond - 4) return;
        lastFrame = time;
        forEachState(function(state) {
            try {
                advance(state, time);
                apply(state, false);
            } catch(e) {
                // A map that has been torn down underneath us: stop animating this aircraft
                delete tracked[state.key];
                if(root.console) root.console.warn('[SmoothMotion] ' + e);
            }
        });
    }

    function applyConfig(settings) {
        var wasEnabled = config.enabled;
        config.enabled = !!settings.enabled;
        config.maxLagSeconds = Math.max(2, Math.min(30, Number(settings.maxLagSeconds) || 5));
        config.framesPerSecond = Math.max(5, Math.min(60, Number(settings.framesPerSecond) || 30));
        if(wasEnabled && !config.enabled) {
            // Leave every marker and trail where VRS would have drawn it
            forEachState(function(state) {
                var details = state.details;
                forget(details);
                if(details.mapMarker && details.aircraft) details.mapMarker.setPosition(details.aircraft.getPosition());
            });
        }
    }

    function fetchConfig() {
        var xhr = new root.XMLHttpRequest();
        xhr.open('GET', 'SmoothMotion/Config.json', true);
        xhr.onreadystatechange = function() {
            if(xhr.readyState !== 4) return;
            // The endpoint goes away if the plugin is removed; keep the current settings then
            if(xhr.status === 200) {
                try { applyConfig(JSON.parse(xhr.responseText)); } catch(e) {}
            }
        };
        xhr.send();
    }

    if(root.requestAnimationFrame) {
        fetchConfig();
        root.setInterval(fetchConfig, 60000);
        root.requestAnimationFrame(frame);
    }
})(window);
