import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const smtpUser = process.env.SMTP_USER || 'ctrlxharsh@gmail.com';
const smtpPass = process.env.SMTP_PASS || 'fgeb wftn hqgn nhcm';
const dealershipEmail = process.env.DEALERSHIP_EMAIL || 'ctrlxharsh@gmail.com';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
});

export interface OrderEmailDetails {
  order_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  customer_address?: string;
  transaction_type: 'RENT' | 'BUY';
  payment_method: string;
  total_amount_usd: number;
  car: {
    brand_name: string;
    model_name: string;
    trim_name: string;
    model_year: number;
    vin: string;
    exterior_color: string;
    interior_color: string;
    primary_image_url?: string;
    fuel_type?: string;
    horsepower?: number;
  };
  date: string;
}

export async function sendOrderEmails(details: OrderEmailDetails) {
  const formattedPrice = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(details.total_amount_usd);
  const vehicleFullName = `${details.car.model_year} ${details.car.brand_name} ${details.car.model_name} ${details.car.trim_name}`;
  const carImage = details.car.primary_image_url || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80';

  // 1. HTML Email to Customer
  const customerHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #1e293b; border-radius: 16px; overflow: hidden; border: 1px solid #334155; }
        .header { background: linear-gradient(135deg, #2563eb, #1d4ed8); padding: 32px; text-align: center; }
        .header h1 { margin: 0; color: #ffffff; font-size: 26px; font-weight: 800; tracking: -0.5px; }
        .header p { margin: 8px 0 0; color: #93c5fd; font-size: 15px; }
        .content { padding: 32px; }
        .badge { display: inline-block; padding: 6px 16px; background: #3b82f620; border: 1px solid #3b82f6; color: #60a5fa; border-radius: 9999px; font-size: 13px; font-weight: 600; text-transform: uppercase; margin-bottom: 20px; }
        .car-card { background: #0f172a; border-radius: 12px; overflow: hidden; border: 1px solid #334155; margin-bottom: 24px; }
        .car-card img { width: 100%; height: 220px; object-fit: cover; }
        .car-info { padding: 20px; }
        .car-info h3 { margin: 0 0 6px; font-size: 20px; color: #ffffff; }
        .car-info p { margin: 0; color: #94a3b8; font-size: 14px; }
        .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; background: #0f172a; padding: 20px; border-radius: 12px; border: 1px solid #334155; }
        .detail-item { margin-bottom: 8px; }
        .detail-item span { display: block; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
        .detail-item strong { font-size: 15px; color: #e2e8f0; }
        .total-box { background: linear-gradient(135deg, #1e1b4b, #311b92); border: 1px solid #6366f1; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px; }
        .total-box span { color: #a5b4fc; font-size: 14px; text-transform: uppercase; letter-spacing: 1px; }
        .total-box h2 { color: #ffffff; margin: 4px 0 0; font-size: 32px; }
        .footer { text-align: center; padding: 20px; color: #64748b; font-size: 13px; border-top: 1px solid #334155; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🏎️ Order Confirmed!</h1>
          <p>Thank you for choosing Amulate Dealership, ${details.customer_name}</p>
        </div>
        <div class="content">
          <div class="badge">${details.transaction_type === 'BUY' ? 'Vehicle Purchase' : 'Rental Agreement'}</div>
          
          <div class="car-card">
            <img src="${carImage}" alt="${vehicleFullName}" />
            <div class="car-info">
              <h3>${vehicleFullName}</h3>
              <p>VIN: ${details.car.vin}</p>
            </div>
          </div>

          <div class="details-grid">
            <div class="detail-item">
              <span>Order Number</span>
              <strong>${details.order_id}</strong>
            </div>
            <div class="detail-item">
              <span>Payment Method</span>
              <strong>${details.payment_method.replace('_', ' ')}</strong>
            </div>
            <div class="detail-item">
              <span>Exterior Color</span>
              <strong>${details.car.exterior_color}</strong>
            </div>
            <div class="detail-item">
              <span>Interior Color</span>
              <strong>${details.car.interior_color}</strong>
            </div>
          </div>

          <div class="total-box">
            <span>Total Amount Paid</span>
            <h2>${formattedPrice}</h2>
          </div>

          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
            Our concierge team will reach out to you at <strong>${details.customer_email}</strong> to arrange vehicle pickup and document transfer.
          </p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} Amulate Automotive Dealership. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // 2. HTML Email to Dealership
  const dealershipHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #020617; color: #f8fafc; margin: 0; padding: 20px; }
        .container { max-width: 600px; margin: 0 auto; background: #0f172a; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b; }
        .header { background: #1e1b4b; padding: 28px; border-bottom: 2px solid #6366f1; }
        .header h1 { margin: 0; color: #a5b4fc; font-size: 22px; font-weight: 700; }
        .content { padding: 28px; }
        .section-title { font-size: 14px; color: #6366f1; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; margin-top: 20px; margin-bottom: 10px; }
        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; background: #1e293b; border-radius: 8px; overflow: hidden; }
        .info-table td { padding: 12px 16px; border-bottom: 1px solid #334155; font-size: 14px; }
        .info-table td.label { color: #94a3b8; width: 40%; font-weight: 500; }
        .info-table td.val { color: #f8fafc; font-weight: 600; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⚡ NEW DEALERSHIP ORDER RECEIVED</h1>
          <p style="margin: 4px 0 0; color: #cbd5e1; font-size: 14px;">Order Ref: ${details.order_id}</p>
        </div>
        <div class="content">
          <div class="section-title">👤 Customer Information</div>
          <table class="info-table">
            <tr><td class="label">Name</td><td class="val">${details.customer_name}</td></tr>
            <tr><td class="label">Email</td><td class="val">${details.customer_email}</td></tr>
            <tr><td class="label">Phone</td><td class="val">${details.customer_phone || 'N/A'}</td></tr>
          </table>

          <div class="section-title">🚘 Vehicle Details</div>
          <table class="info-table">
            <tr><td class="label">Vehicle</td><td class="val">${vehicleFullName}</td></tr>
            <tr><td class="label">VIN</td><td class="val">${details.car.vin}</td></tr>
            <tr><td class="label">Color</td><td class="val">${details.car.exterior_color} / ${details.car.interior_color}</td></tr>
          </table>

          <div class="section-title">💳 Financial Transaction</div>
          <table class="info-table">
            <tr><td class="label">Type</td><td class="val">${details.transaction_type}</td></tr>
            <tr><td class="label">Total Amount</td><td class="val" style="color: #4ade80;">${formattedPrice}</td></tr>
            <tr><td class="label">Payment Method</td><td class="val">${details.payment_method}</td></tr>
            <tr><td class="label">Timestamp</td><td class="val">${new Date(details.date).toLocaleString()}</td></tr>
          </table>
        </div>
      </div>
    </body>
    </html>
  `;

  const targetCustomerEmail = (details.customer_email && details.customer_email.includes('@') && !details.customer_email.includes('cardealer.com'))
    ? details.customer_email
    : 'harsh.awasthik@gmail.com';

  // Send Customer Email directly to customer inbox (harsh.awasthik@gmail.com)
  const customerMailOptions = {
    from: `"Amulate Dealership" <${smtpUser}>`,
    to: targetCustomerEmail,
    subject: `🎉 Order Confirmed! Your ${vehicleFullName} is Ready - #${details.order_id}`,
    html: customerHtml,
  };

  // Send Dealership Email directly to dealership inbox (ctrlxharsh@gmail.com)
  const dealershipMailOptions = {
    from: `"Amulate Order System" <${smtpUser}>`,
    to: dealershipEmail,
    subject: `⚡ [NEW ORDER] ${details.transaction_type} - ${vehicleFullName} (#${details.order_id})`,
    html: dealershipHtml,
  };

  const [customerRes, dealerRes] = await Promise.all([
    transporter.sendMail(customerMailOptions),
    transporter.sendMail(dealershipMailOptions),
  ]);

  console.log(`[Email Service] Customer email sent: ${customerRes.messageId}`);
  console.log(`[Email Service] Dealership email sent: ${dealerRes.messageId}`);

  return { customer_mail_id: customerRes.messageId, dealer_mail_id: dealerRes.messageId };
}
