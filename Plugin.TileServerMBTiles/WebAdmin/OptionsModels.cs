using System;

namespace VirtualRadar.Plugin.TileServerMBTiles.WebAdmin
{
    public class ViewModel
    {
        public long DataVersion { get; set; }
        public bool Enabled { get; set; }
        public string FolderPath { get; set; }
        public bool IsTms { get; set; }
        public string ControlPosition { get; set; }
        public string SliderOrientation { get; set; }

        public ViewModel()
        {
        }

        public ViewModel(Options options) : this()
        {
            RefreshFromSettings(options);
        }

        public void RefreshFromSettings(Options options)
        {
            DataVersion = options.DataVersion;
            Enabled = options.Enabled;
            FolderPath = options.FolderPath ?? "";
            IsTms = options.IsTms;
            ControlPosition = string.IsNullOrEmpty(options.ControlPosition) ? "topright" : options.ControlPosition;
            SliderOrientation = string.IsNullOrEmpty(options.SliderOrientation) ? "vertical" : options.SliderOrientation;
        }

        public void CopyToSettings(Options options)
        {
            options.DataVersion = DataVersion;
            options.Enabled = Enabled;
            options.FolderPath = FolderPath;
            options.IsTms = IsTms;
            options.ControlPosition = string.IsNullOrEmpty(ControlPosition) ? "topright" : ControlPosition;
            options.SliderOrientation = string.IsNullOrEmpty(SliderOrientation) ? "vertical" : SliderOrientation;
        }
    }

    public class SaveOutcomeModel
    {
        public string Outcome { get; set; }
        public ViewModel ViewModel { get; set; }

        public SaveOutcomeModel(string outcome, ViewModel viewModel)
        {
            Outcome = outcome;
            ViewModel = viewModel;
        }
    }
}
