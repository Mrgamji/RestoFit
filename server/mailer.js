const nodemailer = require("nodemailer");

// Configure your SMTP. For dev, use Ethereal or Mailtrap.
// For production, use a real provider (Gmail, SendGrid, etc.)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.ethereal.email",
  port: parseInt(process.env.SMTP_PORT || "587"),
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
});

function formatNaira(amount) {
  return "₦" + Number(amount).toLocaleString("en-NG");
}

async function sendCredentialsEmail({ to, confirmationCode, items, total, delivery_fee, subtotal, address, tempPassword, isNewUser }) {
  const itemRows = items
    .map(i => `<tr><td style="padding:6px 12px;border-bottom:1px solid #eee">${i.quantity}x ${i.name}</td><td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right">${formatNaira(i.price * i.quantity)}</td></tr>`)
    .join("");

  const credentialsBlock = isNewUser && tempPassword
    ? `<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin:16px 0">
        <h3 style="margin:0 0 8px;color:#166534">🎉 Your Restofit account was created!</h3>
        <p style="margin:0;font-size:14px;color:#333">
          <strong>Email:</strong> ${to}<br/>
          <strong>Temporary Password:</strong> <code style="background:#dcfce7;padding:2px 6px;border-radius:4px">${tempPassword}</code>
        </p>
        <p style="margin:8px 0 0;font-size:13px;color:#666">Please change your password after your first login.</p>
      </div>`
    : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#333">
      <div style="background:#16a34a;padding:20px;border-radius:12px 12px 0 0;text-align:center">
        <h1 style="margin:0;color:#fff;font-size:22px">🍽️ Restofit</h1>
        <p style="margin:4px 0 0;color:#dcfce7;font-size:14px">Order Confirmation</p>
      </div>
      <div style="border:1px solid #e5e7eb;border-top:0;padding:20px;border-radius:0 0 12px 12px">
        <p style="font-size:15px">Hi there! Your order has been placed successfully.</p>
        <div style="background:#f9fafb;border-radius:8px;padding:12px;text-align:center;margin:12px 0">
          <p style="margin:0;font-size:13px;color:#666">Confirmation Code</p>
          <p style="margin:4px 0 0;font-size:24px;font-weight:bold;letter-spacing:2px;color:#16a34a">${confirmationCode}</p>
        </div>
        ${credentialsBlock}
        <h3 style="margin:16px 0 8px;font-size:15px">Order Summary</h3>
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          ${itemRows}
          <tr><td style="padding:6px 12px;color:#666">Delivery</td><td style="padding:6px 12px;text-align:right">${formatNaira(delivery_fee)}</td></tr>
          <tr style="font-weight:bold;font-size:15px"><td style="padding:8px 12px;border-top:2px solid #e5e7eb">Total</td><td style="padding:8px 12px;border-top:2px solid #e5e7eb;text-align:right;color:#16a34a">${formatNaira(total)}</td></tr>
        </table>
        <p style="margin:16px 0 4px;font-size:13px;color:#666"><strong>Deliver to:</strong> ${address}</p>
        <hr style="border:0;border-top:1px solid #eee;margin:20px 0"/>
        <p style="font-size:12px;color:#999;text-align:center">Restofit — Delicious food, delivered fast 🚀</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || '"Restofit" <orders@restofit.com>',
    to,
    subject: `Order Confirmed: ${confirmationCode}`,
    html,
  });

  console.log(`📧 Email sent to ${to} — ${confirmationCode}`);
}

module.exports = { sendCredentialsEmail };
