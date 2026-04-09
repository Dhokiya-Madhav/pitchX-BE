const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: process.env.MAIL_PORT,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

exports.sendWelcomeMail = async (to, name) => {
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Welcome to Box Cricket",
    html: `
      <h2>Welcome ${name} 🎉</h2>
      <p>Your account has been successfully created.</p>
      <p>You can now book box cricket slots.</p>
      <br/>
      <b>Box Cricket Team</b>
    `
  });
};

/**
 * @param {string} to
 * @param {string} userName
 * @param {{ groundName: string, date: string, startTime: string, endTime: string, amountRupees: number }[]} items
 * @param {number} totalRupees
 */
exports.sendBookingConfirmationEmail = async (to, userName, items, totalRupees) => {
  const rows = items
    .map(
      (it) => `
    <tr>
      <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(it.groundName)}</td>
      <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(it.date)}</td>
      <td style="padding:8px;border:1px solid #ddd;">${escapeHtml(it.startTime)} – ${escapeHtml(it.endTime)}</td>
      <td style="padding:8px;border:1px solid #ddd;text-align:right;">₹${Number(it.amountRupees).toFixed(0)}</td>
    </tr>`,
    )
    .join("");

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Your booking confirmation",
    html: `
      <h2>Hi ${escapeHtml(userName)},</h2>
      <p>Thank you for your booking. Here are the details:</p>
      <table style="border-collapse:collapse;width:100%;max-width:640px;">
        <thead>
          <tr style="background:#f5f5f5;">
            <th style="padding:8px;border:1px solid #ddd;text-align:left;">Ground</th>
            <th style="padding:8px;border:1px solid #ddd;text-align:left;">Date</th>
            <th style="padding:8px;border:1px solid #ddd;text-align:left;">Time</th>
            <th style="padding:8px;border:1px solid #ddd;text-align:right;">Amount</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="margin-top:16px;"><strong>Total due at the ground: ₹${Number(totalRupees).toFixed(0)}</strong></p>
      <p style="color:#666;font-size:14px;">Pay at the venue. See you there!</p>
      <p><b>Box Cricket Team</b></p>
    `,
  });
};

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * @param {string} to
 * @param {{ name?: string, resetUrl: string }} params
 */
exports.sendPasswordResetEmail = async (to, { name, resetUrl }) => {
  const who = name ? escapeHtml(name) : "there";
  const safeUrl = escapeHtml(resetUrl);
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Reset your password",
    text: `Hi ${name || "there"}, reset your password by opening this link (valid for a limited time): ${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `
      <h2>Hi ${who},</h2>
      <p>You asked to reset your password. Click the link below to choose a new password. This link expires soon.</p>
      <p><a href="${safeUrl}" style="display:inline-block;padding:10px 16px;background:#2563eb;color:#fff;text-decoration:none;border-radius:8px;">Reset password</a></p>
      <p style="font-size:14px;color:#666;">Or copy and paste into your browser:<br/><span style="word-break:break-all;">${safeUrl}</span></p>
      <p style="font-size:14px;color:#666;">If you did not request a reset, you can ignore this email.</p>
      <p><b>Box Cricket Team</b></p>
    `,
  });
};