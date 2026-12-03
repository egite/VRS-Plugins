namespace VirtualRadar.Plugin.SmoothMotion.WinForms
{
    partial class OptionsView
    {
        private System.ComponentModel.IContainer components = null;

        protected override void Dispose(bool disposing)
        {
            if(disposing && (components != null)) {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Windows Form Designer generated code

        private void InitializeComponent()
        {
            this.checkBoxEnabled = new System.Windows.Forms.CheckBox();
            this.buttonOK = new System.Windows.Forms.Button();
            this.buttonCancel = new System.Windows.Forms.Button();
            this.labelMaxLag = new System.Windows.Forms.Label();
            this.numericMaxLag = new System.Windows.Forms.NumericUpDown();
            this.labelFps = new System.Windows.Forms.Label();
            this.numericFps = new System.Windows.Forms.NumericUpDown();
            ((System.ComponentModel.ISupportInitialize)(this.numericMaxLag)).BeginInit();
            ((System.ComponentModel.ISupportInitialize)(this.numericFps)).BeginInit();
            this.SuspendLayout();
            //
            // checkBoxEnabled
            //
            this.checkBoxEnabled.AutoSize = true;
            this.checkBoxEnabled.Location = new System.Drawing.Point(12, 12);
            this.checkBoxEnabled.Name = "checkBoxEnabled";
            this.checkBoxEnabled.Size = new System.Drawing.Size(65, 17);
            this.checkBoxEnabled.TabIndex = 0;
            this.checkBoxEnabled.Text = "Enabled";
            this.checkBoxEnabled.UseVisualStyleBackColor = true;
            //
            // labelMaxLag
            //
            this.labelMaxLag.AutoSize = true;
            this.labelMaxLag.Location = new System.Drawing.Point(12, 44);
            this.labelMaxLag.Name = "labelMaxLag";
            this.labelMaxLag.Text = "Maximum lag (seconds)";
            //
            // numericMaxLag
            //
            this.numericMaxLag.Location = new System.Drawing.Point(189, 42);
            this.numericMaxLag.Minimum = new decimal(2);
            this.numericMaxLag.Maximum = new decimal(30);
            this.numericMaxLag.Value = new decimal(5);
            this.numericMaxLag.Name = "numericMaxLag";
            this.numericMaxLag.Size = new System.Drawing.Size(75, 20);
            this.numericMaxLag.TabIndex = 1;
            //
            // labelFps
            //
            this.labelFps.AutoSize = true;
            this.labelFps.Location = new System.Drawing.Point(12, 72);
            this.labelFps.Name = "labelFps";
            this.labelFps.Text = "Frames per second";
            //
            // numericFps
            //
            this.numericFps.Location = new System.Drawing.Point(189, 70);
            this.numericFps.Minimum = new decimal(5);
            this.numericFps.Maximum = new decimal(60);
            this.numericFps.Value = new decimal(30);
            this.numericFps.Name = "numericFps";
            this.numericFps.Size = new System.Drawing.Size(75, 20);
            this.numericFps.TabIndex = 2;
            //
            // buttonOK
            //
            this.buttonOK.Location = new System.Drawing.Point(108, 108);
            this.buttonOK.Name = "buttonOK";
            this.buttonOK.Size = new System.Drawing.Size(75, 23);
            this.buttonOK.TabIndex = 3;
            this.buttonOK.Text = "OK";
            this.buttonOK.UseVisualStyleBackColor = true;
            this.buttonOK.Click += new System.EventHandler(this.buttonOK_Click);
            //
            // buttonCancel
            //
            this.buttonCancel.DialogResult = System.Windows.Forms.DialogResult.Cancel;
            this.buttonCancel.Location = new System.Drawing.Point(189, 108);
            this.buttonCancel.Name = "buttonCancel";
            this.buttonCancel.Size = new System.Drawing.Size(75, 23);
            this.buttonCancel.TabIndex = 4;
            this.buttonCancel.Text = "Cancel";
            this.buttonCancel.UseVisualStyleBackColor = true;
            //
            // OptionsView
            //
            this.AcceptButton = this.buttonOK;
            this.AutoScaleDimensions = new System.Drawing.SizeF(6F, 13F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.CancelButton = this.buttonCancel;
            this.ClientSize = new System.Drawing.Size(276, 143);
            this.Controls.Add(this.buttonCancel);
            this.Controls.Add(this.buttonOK);
            this.Controls.Add(this.checkBoxEnabled);
            this.Controls.Add(this.labelMaxLag);
            this.Controls.Add(this.numericMaxLag);
            this.Controls.Add(this.labelFps);
            this.Controls.Add(this.numericFps);
            this.FormBorderStyle = System.Windows.Forms.FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.MinimizeBox = false;
            this.Name = "OptionsView";
            this.ShowIcon = false;
            this.ShowInTaskbar = false;
            this.StartPosition = System.Windows.Forms.FormStartPosition.CenterScreen;
            this.Text = "Smooth Motion Options";
            ((System.ComponentModel.ISupportInitialize)(this.numericMaxLag)).EndInit();
            ((System.ComponentModel.ISupportInitialize)(this.numericFps)).EndInit();
            this.ResumeLayout(false);
            this.PerformLayout();
        }

        #endregion

        private System.Windows.Forms.CheckBox checkBoxEnabled;
        private System.Windows.Forms.Button buttonOK;
        private System.Windows.Forms.Button buttonCancel;
        private System.Windows.Forms.Label labelMaxLag;
        private System.Windows.Forms.NumericUpDown numericMaxLag;
        private System.Windows.Forms.Label labelFps;
        private System.Windows.Forms.NumericUpDown numericFps;
    }
}
