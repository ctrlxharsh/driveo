import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { filterFormToolDef, handleFilterFormExecution } from './filter-form-app';
import { paymentGatewayToolDef, handlePaymentGatewayExecution } from './payment-gateway-app';
import {
  searchCars,
  getCarById,
  searchBrandCars,
  getBrandModels,
  getDealershipBrands,
  getBrandCarSpecs,
  getAllUsers,
  getUserByEmail,
  createOrGetUser,
  createAuthSession,
  validateAuthSession
} from './db';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// ==================== UNIFIED BETTER-AUTH API ROUTES ====================

// List existing accounts in Dealership SQLite
app.get('/api/auth/users', (req, res) => {
  try {
    const users = getAllUsers();
    res.json({ success: true, users });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Login / Authenticate User
app.post('/api/auth/login', (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }
    const user = createOrGetUser(name || email.split('@')[0], email);
    const session = createAuthSession(user.id);
    res.json({ success: true, user, session });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Verify Session Token
app.get('/api/auth/session', (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ success: false, user: null });
    }
    const user = validateAuthSession(token);
    if (!user) {
      return res.status(401).json({ success: false, user: null });
    }
    res.json({ success: true, user });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

import { ListResourcesRequestSchema, ReadResourceRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { getFilterFormHtmlResource, getPaymentGatewayHtmlResource } from './mcp-html-resources';

// ==================== MCP SERVER SETUP ====================

const mcpServer = new Server(
  {
    name: 'dealership-mcp-apps-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {}
    },
  }
);

// Register Available MCP Resources (Standalone UI Apps)
mcpServer.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: 'resource://mcp-app/filter-form',
        name: 'Dealership Vehicle Filter Form MCP App',
        description: 'Standalone HTML/React Web Component for interactive vehicle filtering',
        mimeType: 'text/html'
      },
      {
        uri: 'resource://mcp-app/payment-gateway',
        name: 'Dealership Unified Payment Gateway MCP App',
        description: 'Standalone HTML/React Web Component for vehicle checkout and financing',
        mimeType: 'text/html'
      }
    ]
  };
});

// Read MCP Resource (Return Standalone Component HTML)
mcpServer.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  if (uri === 'resource://mcp-app/filter-form') {
    return {
      contents: [
        {
          uri,
          mimeType: 'text/html',
          text: getFilterFormHtmlResource()
        }
      ]
    };
  } else if (uri === 'resource://mcp-app/payment-gateway') {
    return {
      contents: [
        {
          uri,
          mimeType: 'text/html',
          text: getPaymentGatewayHtmlResource()
        }
      ]
    };
  }

  throw new Error(`Resource not found: ${uri}`);
});

// Register Available Tools
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      filterFormToolDef,
      paymentGatewayToolDef,
      {
        name: 'search_cars',
        description: 'Direct SQL inventory query tool matching min/max price, body style, fuel, brand, and transaction mode (BUY vs RENT) parameters.',
        inputSchema: {
          type: 'object',
          properties: {
            transaction_type: { type: 'string', enum: ['BUY', 'RENT'], description: 'Transaction mode: BUY for purchase, RENT for daily rental' },
            min_price: { type: 'number', description: 'Minimum price filter in USD (listing price or daily rental rate)' },
            max_price: { type: 'number', description: 'Maximum price filter in USD (listing price or daily rental rate)' },
            body_style: { type: 'string' },
            fuel_type: { type: 'string' },
            min_horsepower: { type: 'number' },
            brand: { type: 'string', description: 'Car brand name (BMW, Tesla, Ford, Toyota, Chevrolet, Tata)' },
            sort_by: { type: 'string', enum: ['price_asc', 'price_desc', 'hp_desc', 'hp_asc', 'year_desc', 'zero_to_sixty_asc', 'speed', 'torque_desc'], description: 'Sort criteria for inventory ranking' },
            limit: { type: 'number' }
          }
        }
      },
      {
        name: 'search_brand_cars',
        description: 'Search vehicles exclusively within a specific car brand (BMW, Tesla, Ford, Toyota, Chevrolet, Tata) with custom filters.',
        inputSchema: {
          type: 'object',
          properties: {
            brand: { type: 'string', description: 'Car brand (BMW, Tesla, Ford, Toyota, Chevrolet, Tata)' },
            model_name: { type: 'string', description: 'Specific model or keyword' },
            transaction_type: { type: 'string', enum: ['BUY', 'RENT'] },
            min_price: { type: 'number' },
            max_price: { type: 'number' },
            fuel_type: { type: 'string' },
            body_style: { type: 'string' },
            min_horsepower: { type: 'number' },
            limit: { type: 'number' }
          },
          required: ['brand']
        }
      },
      {
        name: 'get_brand_models',
        description: 'List all distinct vehicle model lines, starting prices, and horsepower under a specific car brand.',
        inputSchema: {
          type: 'object',
          properties: {
            brand: { type: 'string', description: 'Car brand name (e.g. BMW, Tesla, Ford, Toyota, Chevrolet, Tata)' }
          },
          required: ['brand']
        }
      },
      {
        name: 'get_dealership_brands',
        description: 'List all active car dealership brands with origin country and available inventory counts.',
        inputSchema: {
          type: 'object',
          properties: {}
        }
      },
      {
        name: 'get_brand_car_specs',
        description: 'Retrieve full mechanical, dimensional, powertrain, and pricing specifications for a vehicle trim ID.',
        inputSchema: {
          type: 'object',
          properties: {
            trim_id: { type: 'number', description: 'Vehicle Trim ID' },
            brand: { type: 'string', description: 'Optional brand name' }
          },
          required: ['trim_id']
        }
      },
      {
        name: 'get_car_by_id',
        description: 'Retrieves a single vehicle from SQLite inventory by inventory ID.',
        inputSchema: {
          type: 'object',
          properties: {
            inventory_id: { type: 'number', description: 'Inventory ID' }
          },
          required: ['inventory_id']
        }
      }
    ],
  };
});

// Helper tool executor
function executeToolByName(name: string, args: any) {
  if (name === 'dealership_filter_form') {
    return handleFilterFormExecution(args);
  } else if (name === 'dealership_payment_gateway') {
    return handlePaymentGatewayExecution(args);
  } else if (name === 'get_car_by_id') {
    const car = getCarById(Number(args.inventory_id));
    return { car };
  } else if (name === 'search_cars') {
    const cars = searchCars(args);
    return { count: cars.length, cars };
  } else if (name === 'search_brand_cars' || name.startsWith('search_') && name.endsWith('_dealership')) {
    const brandName = args.brand || (name.includes('bmw') ? 'BMW' : name.includes('tesla') ? 'Tesla' : name.includes('ford') ? 'Ford' : name.includes('toyota') ? 'Toyota' : name.includes('chevrolet') ? 'Chevrolet' : name.includes('tata') ? 'Tata' : 'All');
    const cars = searchBrandCars(brandName, args);
    return { brand: brandName, count: cars.length, cars };
  } else if (name === 'get_brand_models') {
    const models = getBrandModels(args.brand || 'BMW');
    return { brand: args.brand, models };
  } else if (name === 'get_dealership_brands') {
    const brands = getDealershipBrands();
    return { count: brands.length, brands };
  } else if (name === 'get_brand_car_specs') {
    const specs = getBrandCarSpecs(Number(args.trim_id), args.brand);
    return { specs };
  }
  throw new Error(`Unknown tool requested: ${name}`);
}

// Handle Tool Call Execution
mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const result = await executeToolByName(name, args as any);
    if (name === 'dealership_filter_form' || name === 'dealership_payment_gateway') {
      return result;
    }
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: `Error executing tool '${name}': ${err.message}` }],
      isError: true,
    };
  }
});

// Serve Standalone MCP App HTML Web Components via HTTP
app.get('/resources/mcp-app/filter-form', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(getFilterFormHtmlResource(req.query));
});

app.get('/resources/mcp-app/payment-gateway', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(getPaymentGatewayHtmlResource(req.query, String(req.query.mode || 'BUY')));
});

// Direct REST API for executing MCP tools without mandatory SSE handshake
app.post('/api/tools/call', async (req, res) => {
  try {
    const { name, arguments: args } = req.body.params || req.body;
    const toolName = name || req.body.name;
    const toolArgs = args || req.body.arguments || {};

    const result = await executeToolByName(toolName, toolArgs);
    if (toolName === 'dealership_filter_form' || toolName === 'dealership_payment_gateway') {
      return res.json({ jsonrpc: '2.0', id: req.body.id || 1, result });
    }
    return res.json({
      jsonrpc: '2.0',
      id: req.body.id || 1,
      result: {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// SSE Endpoint Transport Mapping
let sseTransport: SSEServerTransport | null = null;

app.get('/sse', async (req, res) => {
  console.log('[MCP Server] New SSE connection established.');
  sseTransport = new SSEServerTransport('/messages', res);
  await mcpServer.connect(sseTransport);
});

app.post('/messages', async (req, res) => {
  if (sseTransport) {
    await sseTransport.handlePostMessage(req, res);
  } else {
    // Direct JSON-RPC execution fallback if SSE is not active
    try {
      const { name, arguments: args } = req.body.params || {};
      const result = await executeToolByName(name, args || {});
      return res.json({
        jsonrpc: '2.0',
        id: req.body.id || 1,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
        }
      });
    } catch (e: any) {
      res.status(400).send(e.message || 'No active SSE session found.');
    }
  }
});

// Standard REST status route
app.get('/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    server: 'dealership-mcp-apps-server',
    version: '1.0.0',
    auth_engine: 'Better-Auth SQLite Unified',
    tools: [
      'dealership_filter_form',
      'dealership_payment_gateway',
      'search_cars',
      'search_brand_cars',
      'get_brand_models',
      'get_dealership_brands',
      'get_brand_car_specs',
      'get_car_by_id'
    ]
  });
});

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚗 Dealership MCP Apps Server Running on http://localhost:${PORT}`);
  console.log(`🔑 Unified Better-Auth API: http://localhost:${PORT}/api/auth`);
  console.log(`🔌 SSE Transport Endpoint: http://localhost:${PORT}/sse`);
  console.log(`====================================================`);
});
