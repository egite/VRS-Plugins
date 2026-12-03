using System;
using System.Windows.Forms;
using VirtualRadar.WinForms;

namespace VirtualRadar.Plugin.SmoothMotion.WinForms
{
    public partial class OptionsView : BaseForm
    {
        public Options Options { get; set; }

        public OptionsView()
        {
            InitializeComponent();
        }

        protected override void OnLoad(EventArgs e)
        {
            base.OnLoad(e);

            if(!DesignMode) {
                checkBoxEnabled.Checked = Options.Enabled;
                numericMaxLag.Value = Options.MaxLagSeconds;
                numericFps.Value = Options.FramesPerSecond;
            }
        }

        private void buttonOK_Click(object sender, EventArgs e)
        {
            Options.Enabled = checkBoxEnabled.Checked;
            Options.MaxLagSeconds = (int)numericMaxLag.Value;
            Options.FramesPerSecond = (int)numericFps.Value;
            DialogResult = DialogResult.OK;
            Close();
        }
    }
}
