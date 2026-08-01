using System;
using System.IO;
using System.Windows.Forms;
using VirtualRadar.WinForms;

namespace VirtualRadar.Plugin.TileServerMBTiles.WinForms
{
    public partial class OptionsView : BaseForm
    {
        public Options Options { get; set; }

        // Value keys must match the Leaflet positions used by the injected script.
        private static readonly string[] _PositionValues = { "topright", "middleright", "bottomright", "bottomleft", "middleleft" };
        private static readonly string[] _PositionLabels = { "Upper right", "Middle right", "Lower right", "Bottom left", "Middle left" };

        private static readonly string[] _OrientationValues = { "vertical", "horizontal" };
        private static readonly string[] _OrientationLabels = { "Vertical (up / down)", "Horizontal (left / right)" };

        public OptionsView()
        {
            InitializeComponent();
        }

        protected override void OnLoad(EventArgs e)
        {
            base.OnLoad(e);

            if(!DesignMode) {
                checkBoxEnabled.Checked = Options.Enabled;
                textBoxFolder.Text = Options.FolderPath ?? "";
                checkBoxIsTms.Checked = Options.IsTms;

                comboBoxControlPosition.Items.Clear();
                comboBoxControlPosition.Items.AddRange(_PositionLabels);
                var posIndex = Array.IndexOf(_PositionValues, Options.ControlPosition ?? "topright");
                comboBoxControlPosition.SelectedIndex = posIndex >= 0 ? posIndex : 0;

                comboBoxSliderOrientation.Items.Clear();
                comboBoxSliderOrientation.Items.AddRange(_OrientationLabels);
                var orientIndex = Array.IndexOf(_OrientationValues, Options.SliderOrientation ?? "vertical");
                comboBoxSliderOrientation.SelectedIndex = orientIndex >= 0 ? orientIndex : 0;

                UpdateFileCount();
            }
        }

        private void buttonBrowse_Click(object sender, EventArgs e)
        {
            using(var dialog = new FolderBrowserDialog()) {
                dialog.Description = "Select folder containing .mbtiles files";
                var currentPath = textBoxFolder.Text.Trim();
                if(Directory.Exists(currentPath)) {
                    dialog.SelectedPath = currentPath;
                }

                if(dialog.ShowDialog() == DialogResult.OK) {
                    textBoxFolder.Text = dialog.SelectedPath;
                    UpdateFileCount();
                }
            }
        }

        private void textBoxFolder_TextChanged(object sender, EventArgs e)
        {
            UpdateFileCount();
        }

        private void UpdateFileCount()
        {
            var folder = textBoxFolder.Text.Trim();
            if(Directory.Exists(folder)) {
                var count = Directory.GetFiles(folder, "*.mbtiles").Length;
                labelFileCount.Text = $"{count} .mbtiles file(s) found";
            } else {
                labelFileCount.Text = string.IsNullOrEmpty(folder) ? "" : "Folder not found";
            }
        }

        private void buttonOK_Click(object sender, EventArgs e)
        {
            Options.Enabled = checkBoxEnabled.Checked;
            Options.FolderPath = textBoxFolder.Text.Trim();
            Options.IsTms = checkBoxIsTms.Checked;
            var posIndex = comboBoxControlPosition.SelectedIndex;
            Options.ControlPosition = posIndex >= 0 ? _PositionValues[posIndex] : "topright";
            var orientIndex = comboBoxSliderOrientation.SelectedIndex;
            Options.SliderOrientation = orientIndex >= 0 ? _OrientationValues[orientIndex] : "vertical";

            DialogResult = DialogResult.OK;
            Close();
        }
    }
}
