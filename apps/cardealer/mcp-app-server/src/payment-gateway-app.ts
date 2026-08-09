import { getCarById, recordTransaction } from './db';
import { sendOrderEmails } from './email-service';

export const paymentGatewayToolDef = {
  name: 'dealership_payment_gateway',
  description: 'Opens the Dealership Payment Gateway widget to complete a vehicle purchase or rental agreement, record transaction details, and dispatch confirmation emails.',
  inputSchema: {
    type: 'object',
    properties: {
      inventory_id: { type: 'number', description: 'Specific vehicle inventory ID' },
      transaction_type: { type: 'string', enum: ['RENT', 'BUY'], description: 'Transaction type' },
      payment_method: { type: 'string', description: 'Payment method (CREDIT_CARD, ACH_TRANSFER, FINANCING)' },
      total_amount_usd: { type: 'number', description: 'Total price or rental cost in USD' },
      customer_name: { type: 'string', description: 'Customer full name' },
      customer_email: { type: 'string', description: 'Customer email address' },
      customer_phone: { type: 'string', description: 'Customer phone number' },
      rental_days: { type: 'number', description: 'Number of rental days if transaction_type is RENT' }
    },
    required: ['inventory_id', 'transaction_type', 'payment_method', 'total_amount_usd', 'customer_name', 'customer_email']
  }
};

export async function handlePaymentGatewayExecution(args: {
  inventory_id: number;
  transaction_type: 'RENT' | 'BUY';
  payment_method: string;
  total_amount_usd: number;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  rental_days?: number;
}) {
  const car = getCarById(args.inventory_id);
  if (!car) {
    throw new Error(`Inventory item #${args.inventory_id} not found or no longer available.`);
  }

  // 1. Record Transaction in SQLite
  const transaction = recordTransaction({
    inventory_id: args.inventory_id,
    trim_id: car.trim_id,
    transaction_type: args.transaction_type,
    total_amount_usd: args.total_amount_usd,
    payment_method: args.payment_method,
    customer_email: args.customer_email,
    customer_name: args.customer_name,
    customer_phone: args.customer_phone,
    rental_days: args.rental_days
  });

  // 2. Dispatch Dual SMTP Emails
  let emailStatus = { success: false, error: '' };
  try {
    const emailRes = await sendOrderEmails({
      order_id: transaction.order_id,
      customer_name: args.customer_name,
      customer_email: args.customer_email,
      customer_phone: args.customer_phone,
      transaction_type: args.transaction_type,
      payment_method: args.payment_method,
      total_amount_usd: args.total_amount_usd,
      car: {
        brand_name: car.brand_name,
        model_name: car.model_name,
        trim_name: car.trim_name,
        model_year: car.model_year,
        vin: car.vin,
        exterior_color: car.exterior_color,
        interior_color: car.interior_color,
        primary_image_url: car.primary_image_url,
        fuel_type: car.fuel_type,
        horsepower: car.horsepower
      },
      date: transaction.date
    });
    emailStatus.success = true;
  } catch (err: any) {
    console.error('[Payment MCP App] Email sending error:', err);
    emailStatus.error = err?.message || 'Failed to dispatch SMTP email.';
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          status: 'SUCCESS',
          order_id: transaction.order_id,
          message: `Order #${transaction.order_id} successfully executed! Emails dispatched.`,
          transaction_type: args.transaction_type,
          amount_paid: args.total_amount_usd,
          car_details: `${car.model_year} ${car.brand_name} ${car.model_name} ${car.trim_name}`,
          email_dispatched: emailStatus
        }, null, 2)
      }
    ],
    _mcp_app: {
      app_id: 'dealership_payment_gateway',
      view_type: 'PaymentGatewayWidget',
      props: {
        inventory_id: args.inventory_id,
        order_id: transaction.order_id,
        status: 'COMPLETED'
      }
    }
  };
}
