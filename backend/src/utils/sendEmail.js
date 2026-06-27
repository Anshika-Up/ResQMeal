const nodemailer = require('nodemailer');

/**
 * Sends an email using nodemailer.
 * Uses SMTP credentials from environment variables.
 * Falls back to Ethereal (fake SMTP) if no env vars set — useful for dev/testing.
 */
const sendEmail = async ({ to, subject, html }) => {
  let transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    // Production: use real SMTP (Gmail, SendGrid, etc.)
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || '"ResQMeal 🍽️" <noreply@resqmeal.app>',
    to,
    subject,
    html
  });

  // Log Ethereal preview URL in development
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log('[Email] Preview URL (Ethereal):', previewUrl);
  }

  return info;
};

module.exports = sendEmail;
