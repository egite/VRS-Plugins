using System;
using System.Collections.Generic;
using System.ComponentModel;

namespace VirtualRadar.Plugin.SmoothMotion
{
    public class Options : INotifyPropertyChanged
    {
        public long DataVersion { get; set; }

        private bool _Enabled = true;
        public bool Enabled
        {
            get { return _Enabled; }
            set { SetField(ref _Enabled, value, nameof(Enabled)); }
        }

        private int _MaxLagSeconds = 5;
        /// <summary>The most the displayed aircraft may trail the newest report, in seconds.</summary>
        public int MaxLagSeconds
        {
            get { return _MaxLagSeconds; }
            set { SetField(ref _MaxLagSeconds, Math.Max(2, Math.Min(30, value)), nameof(MaxLagSeconds)); }
        }

        private int _FramesPerSecond = 30;
        public int FramesPerSecond
        {
            get { return _FramesPerSecond; }
            set { SetField(ref _FramesPerSecond, Math.Max(5, Math.Min(60, value)), nameof(FramesPerSecond)); }
        }

        public event PropertyChangedEventHandler PropertyChanged;

        protected virtual void OnPropertyChanged(PropertyChangedEventArgs args)
        {
            var handler = PropertyChanged;
            if(handler != null) {
                handler(this, args);
            }
        }

        protected bool SetField<T>(ref T field, T value, string fieldName)
        {
            var result = !EqualityComparer<T>.Default.Equals(field, value);
            if(result) {
                field = value;
                OnPropertyChanged(new PropertyChangedEventArgs(fieldName));
            }
            return result;
        }
    }
}
