/**
 * Standalone HTML/React Web Component Generator for MCP Application Resources
 * Exposed over MCP URIs:
 * - resource://mcp-app/filter-form
 * - resource://mcp-app/payment-gateway
 * - resource://mcp-app/car-catalog
 */

export function getFilterFormHtmlResource(presets: any = {}): string {
  const presetBrand = presets.preset_brand || 'All';
  const presetTxType = presets.preset_transaction_type || presets.transaction_type || 'BUY';
  const presetMinPrice = presets.preset_min_price || presets.min_price || (presetTxType === 'RENT' ? 20 : 15000);
  const presetMaxPrice = presets.preset_max_price || presets.max_price || (presetTxType === 'RENT' ? 180 : 85000);
  const presetBodyStyle = presets.preset_body_style || 'All';
  const presetFuelType = presets.preset_fuel_type || 'All';
  const presetSeating = presets.preset_seating || 'All';
  const presetDrivetrain = presets.preset_drivetrain || 'All';
  const presetShowTech = Boolean(presets.preset_show_tech);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dealership Vehicle Filter Form MCP App</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .chip-active { background-color: #2563eb; color: #ffffff; border-color: #2563eb; }
    .chip-inactive { background-color: #f1f5f9; color: #334155; border-color: #e2e8f0; }
  </style>
</head>
<body class="bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-sm max-w-2xl mx-auto my-2 text-slate-800">
  <div class="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
    <div class="flex items-center space-x-2">
      <span class="text-xl">🚗</span>
      <div>
        <h3 class="font-bold text-sm text-slate-900">Dealership Inventory Search</h3>
        <p class="text-xs text-slate-500">Standalone MCP App Resource (resource://mcp-app/filter-form)</p>
      </div>
    </div>
    <span class="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-semibold rounded-full uppercase">MCP App</span>
  </div>

  <form id="mcp-filter-form" class="space-y-4">
    <!-- Mode Switcher (Buy vs Rent) -->
    <div>
      <label class="block text-xs font-semibold text-slate-700 mb-1">Transaction Type</label>
      <div class="flex bg-slate-200 p-1 rounded-xl gap-1">
        <button type="button" id="btn-mode-buy" class="flex-1 py-1.5 text-xs font-bold rounded-lg transition ${presetTxType === 'BUY' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 hover:bg-slate-300/60'}">
          🏷️ Outright Purchase
        </button>
        <button type="button" id="btn-mode-rent" class="flex-1 py-1.5 text-xs font-bold rounded-lg transition ${presetTxType === 'RENT' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-700 hover:bg-slate-300/60'}">
          🔑 Daily Rental
        </button>
      </div>
      <input type="hidden" id="transaction_type" value="${presetTxType}" />
    </div>

    <!-- Brand & Body Style -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
        <select id="brand" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none">
          <option value="All" ${presetBrand === 'All' ? 'selected' : ''}>All Brands</option>
          <option value="BMW" ${presetBrand === 'BMW' ? 'selected' : ''}>BMW</option>
          <option value="Tesla" ${presetBrand === 'Tesla' ? 'selected' : ''}>Tesla</option>
          <option value="Ford" ${presetBrand === 'Ford' ? 'selected' : ''}>Ford</option>
          <option value="Toyota" ${presetBrand === 'Toyota' ? 'selected' : ''}>Toyota</option>
          <option value="Chevrolet" ${presetBrand === 'Chevrolet' ? 'selected' : ''}>Chevrolet</option>
          <option value="Tata" ${presetBrand === 'Tata' ? 'selected' : ''}>Tata</option>
        </select>
      </div>

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Body Style</label>
        <select id="body_style" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none">
          <option value="All" ${presetBodyStyle === 'All' ? 'selected' : ''}>All Styles</option>
          <option value="SUV" ${presetBodyStyle === 'SUV' ? 'selected' : ''}>SUV</option>
          <option value="Sedan" ${presetBodyStyle === 'Sedan' ? 'selected' : ''}>Sedan</option>
          <option value="Coupe" ${presetBodyStyle === 'Coupe' ? 'selected' : ''}>Coupe</option>
          <option value="Hatchback" ${presetBodyStyle === 'Hatchback' ? 'selected' : ''}>Hatchback</option>
        </select>
      </div>
    </div>

    <!-- Fuel Type Chips -->
    <div>
      <label class="block text-xs font-semibold text-slate-700 mb-1.5">Powertrain / Fuel Type</label>
      <div class="flex flex-wrap gap-2" id="fuel-chips">
        <button type="button" data-value="All" class="chip ${presetFuelType === 'All' ? 'chip-active' : 'chip-inactive'} px-3 py-1.5 text-xs font-medium rounded-xl border transition">All</button>
        <button type="button" data-value="Electric" class="chip ${presetFuelType === 'Electric' ? 'chip-active' : 'chip-inactive'} px-3 py-1.5 text-xs font-medium rounded-xl border transition">⚡ Electric</button>
        <button type="button" data-value="Hybrid" class="chip ${presetFuelType === 'Hybrid' ? 'chip-active' : 'chip-inactive'} px-3 py-1.5 text-xs font-medium rounded-xl border transition">🌱 Hybrid</button>
        <button type="button" data-value="Gasoline" class="chip ${presetFuelType === 'Gasoline' ? 'chip-active' : 'chip-inactive'} px-3 py-1.5 text-xs font-medium rounded-xl border transition">⛽ Gasoline</button>
      </div>
      <input type="hidden" id="fuel_type" value="${presetFuelType}" />
    </div>

    <!-- Combined Dual-Handle Price Range Slider -->
    <div>
      <div class="flex justify-between items-center mb-1.5 font-semibold text-slate-700">
        <label id="slider-label" class="text-xs font-semibold text-slate-700">Target Price Range ($ USD)</label>
        <span class="text-xs font-bold text-blue-600" id="range-price-display">$${presetMinPrice.toLocaleString()} – $${presetMaxPrice.toLocaleString()}</span>
      </div>

      <div class="relative w-full h-7 flex items-center">
        <div class="h-2 w-full bg-slate-200 rounded-lg absolute"></div>
        <div id="slider-track" class="h-2 bg-blue-600 rounded-lg absolute"></div>

        <input type="range" id="min_price" min="0" max="200000" step="2500" value="${presetMinPrice}" class="absolute w-full appearance-none bg-transparent pointer-events-none z-20 focus:outline-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none" />

        <input type="range" id="max_price" min="0" max="200000" step="2500" value="${presetMaxPrice}" class="absolute w-full appearance-none bg-transparent pointer-events-none z-30 focus:outline-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-blue-600 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none" />
      </div>

      <div id="slider-ticks" class="flex justify-between text-[10px] text-slate-400 font-medium px-0.5 mt-1">
        <span>$0</span>
        <span>$50k</span>
        <span>$100k</span>
        <span>$150k</span>
        <span>$200k</span>
      </div>
    </div>

    <!-- Toggle Technical Specs -->
    <div>
      <button type="button" id="toggle-tech-btn" class="text-xs font-semibold text-blue-600 hover:underline flex items-center space-x-1">
        <span>⚙️ ${presetShowTech ? 'Hide Advanced Technical Filters' : 'Show Advanced Technical Filters'}</span>
      </button>
    </div>

    <div id="tech-section" class="${presetShowTech ? '' : 'hidden'} bg-white p-3 rounded-xl border border-slate-200 grid grid-cols-2 gap-3">
      <div>
        <label class="block text-[11px] font-medium text-slate-600 mb-1">Drivetrain</label>
        <select id="drivetrain" class="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs">
          <option value="All" ${presetDrivetrain === 'All' ? 'selected' : ''}>All</option>
          <option value="AWD" ${presetDrivetrain === 'AWD' ? 'selected' : ''}>AWD</option>
          <option value="RWD" ${presetDrivetrain === 'RWD' ? 'selected' : ''}>RWD</option>
          <option value="FWD" ${presetDrivetrain === 'FWD' ? 'selected' : ''}>FWD</option>
        </select>
      </div>

      <div>
        <label class="block text-[11px] font-medium text-slate-600 mb-1">Seating</label>
        <select id="seating_capacity" class="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs">
          <option value="All" ${presetSeating === 'All' ? 'selected' : ''}>All</option>
          <option value="2" ${presetSeating === '2' ? 'selected' : ''}>2 Seats</option>
          <option value="5" ${presetSeating === '5' ? 'selected' : ''}>5+ Seats</option>
        </select>
      </div>
    </div>

    <!-- Submit Button -->
    <button type="submit" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-2">
      <span>Search Dealership Database</span>
      <span>🔍</span>
    </button>
  </form>

  <script>
    let activeTxType = '${presetTxType}';
    const txTypeInput = document.getElementById('transaction_type');
    const btnBuy = document.getElementById('btn-mode-buy');
    const btnRent = document.getElementById('btn-mode-rent');

    const minPriceInput = document.getElementById('min_price');
    const maxPriceInput = document.getElementById('max_price');
    const rangeDisplay = document.getElementById('range-price-display');
    const sliderTrack = document.getElementById('slider-track');
    const sliderLabel = document.getElementById('slider-label');
    const sliderTicks = document.getElementById('slider-ticks');

    function syncModeUI() {
      const maxLimit = activeTxType === 'RENT' ? 300 : 200000;
      const stepVal = activeTxType === 'RENT' ? 5 : 2500;

      minPriceInput.max = maxLimit;
      minPriceInput.step = stepVal;
      maxPriceInput.max = maxLimit;
      maxPriceInput.step = stepVal;

      if (activeTxType === 'RENT') {
        btnRent.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition bg-emerald-600 text-white shadow-xs';
        btnBuy.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition text-slate-700 hover:bg-slate-300/60';
        sliderLabel.textContent = 'Target Rental Rate ($ USD / day)';
        sliderTicks.innerHTML = '<span>$0/day</span><span>$75/day</span><span>$150/day</span><span>$225/day</span><span>$300/day</span>';
      } else {
        btnBuy.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition bg-blue-600 text-white shadow-xs';
        btnRent.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition text-slate-700 hover:bg-slate-300/60';
        sliderLabel.textContent = 'Target Price Range ($ USD)';
        sliderTicks.innerHTML = '<span>$0</span><span>$50k</span><span>$100k</span><span>$150k</span><span>$200k</span>';
      }
      txTypeInput.value = activeTxType;
      updateDualSlider();
    }

    btnBuy.addEventListener('click', () => {
      if (activeTxType !== 'BUY') {
        activeTxType = 'BUY';
        if (Number(maxPriceInput.value) <= 1000) {
          minPriceInput.value = 15000;
          maxPriceInput.value = 85000;
        }
        syncModeUI();
      }
    });

    btnRent.addEventListener('click', () => {
      if (activeTxType !== 'RENT') {
        activeTxType = 'RENT';
        if (Number(maxPriceInput.value) > 1000) {
          minPriceInput.value = 20;
          maxPriceInput.value = 180;
        }
        syncModeUI();
      }
    });

    function updateDualSlider() {
      const maxLimit = activeTxType === 'RENT' ? 300 : 200000;
      const stepVal = activeTxType === 'RENT' ? 5 : 2500;

      let minVal = Number(minPriceInput.value);
      let maxVal = Number(maxPriceInput.value);

      if (minVal > maxVal - stepVal) {
        minVal = maxVal - stepVal;
        minPriceInput.value = minVal;
      }
      if (maxVal < minVal + stepVal) {
        maxVal = minVal + stepVal;
        maxPriceInput.value = maxVal;
      }

      const minPercent = (minVal / maxLimit) * 100;
      const maxPercent = (maxVal / maxLimit) * 100;

      sliderTrack.style.left = minPercent + '%';
      sliderTrack.style.width = (maxPercent - minPercent) + '%';

      if (activeTxType === 'RENT') {
        rangeDisplay.textContent = '$' + minVal + '/day – $' + maxVal + '/day';
      } else {
        rangeDisplay.textContent = '$' + minVal.toLocaleString() + ' – $' + maxVal.toLocaleString();
      }
    }

    minPriceInput.addEventListener('input', updateDualSlider);
    maxPriceInput.addEventListener('input', updateDualSlider);
    syncModeUI();

    const fuelChips = document.querySelectorAll('#fuel-chips button');
    const fuelInput = document.getElementById('fuel_type');
    fuelChips.forEach(chip => {
      chip.addEventListener('click', () => {
        fuelChips.forEach(c => {
          c.classList.remove('chip-active');
          c.classList.add('chip-inactive');
        });
        chip.classList.remove('chip-inactive');
        chip.classList.add('chip-active');
        fuelInput.value = chip.getAttribute('data-value');
      });
    });

    const toggleTechBtn = document.getElementById('toggle-tech-btn');
    const techSection = document.getElementById('tech-section');
    toggleTechBtn.addEventListener('click', () => {
      techSection.classList.toggle('hidden');
    });

    document.getElementById('mcp-filter-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const filters = {
        brand: document.getElementById('brand').value,
        transaction_type: txTypeInput.value,
        body_style: document.getElementById('body_style').value,
        fuel_type: fuelInput.value,
        min_price: Number(minPriceInput.value),
        max_price: Number(maxPriceInput.value),
        drivetrain: document.getElementById('drivetrain').value,
        seating_capacity: document.getElementById('seating_capacity').value
      };

      if (window.parent) {
        window.parent.postMessage({ type: 'MCP_FILTER_SUBMIT', filters }, '*');
      }
    });
  </script>
</body>
</html>`;
}

export function getPaymentGatewayHtmlResource(params: any = {}, modeParam: string = 'BUY'): string {
  const inventoryId = Number(params.inventory_id || 1001);
  const brandName = params.brand_name || 'Tesla';
  const modelName = params.model_name || 'Model Y';
  const trimName = params.trim_name || 'Long Range AWD';
  const modelYear = params.model_year || 2024;
  const listingPrice = Number(params.listing_price_usd || 48990);
  const rentalDailyRate = Number(params.rental_daily_rate_usd || 89);
  const imageUrl = params.primary_image_url || 'https://imgd.aeplcdn.com/0x0/n/cw/ec/42611/tata-nexon-ev-right-front-three-quarter6.jpeg';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dealership Unified Payment Gateway MCP App</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  </style>
</head>
<body class="bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-sm max-w-xl mx-auto my-2 text-slate-800">
  <div class="flex justify-between items-center pb-3 border-b border-slate-200 mb-4">
    <div class="flex items-center space-x-2">
      <span class="text-xl">💳</span>
      <div>
        <h3 class="font-bold text-sm text-slate-900">Driveo Unified Payment Gateway</h3>
        <p class="text-xs text-slate-500">Standalone MCP App Resource (resource://mcp-app/payment-gateway)</p>
      </div>
    </div>
    <span class="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 font-bold rounded-full uppercase">Secure MCP App</span>
  </div>

  <div id="checkout-view">
    <!-- Mode Switcher (Buy vs Rent) -->
    <div class="flex bg-slate-200 p-1 rounded-xl mb-4">
      <button id="mode-buy-btn" class="flex-1 py-1.5 text-xs font-bold rounded-lg transition bg-white text-slate-900 shadow-xs">
        🏷️ Outright Purchase
      </button>
      <button id="mode-rent-btn" class="flex-1 py-1.5 text-xs font-bold rounded-lg transition text-slate-600 hover:text-slate-900">
        🔑 Daily Rental
      </button>
    </div>

    <!-- Vehicle Summary Card -->
    <div class="bg-white p-3 rounded-xl border border-slate-200 flex items-center space-x-3 mb-4">
      <img src="${imageUrl}" alt="Vehicle" class="w-16 h-16 object-cover rounded-lg bg-slate-100 shrink-0" />
      <div class="flex-1 min-w-0">
        <h4 class="font-bold text-xs text-slate-900 truncate">${modelYear} ${brandName} ${modelName}</h4>
        <p class="text-[11px] text-slate-500 truncate">${trimName}</p>
        <p id="total-price-tag" class="text-xs font-bold text-emerald-600 mt-1">$${listingPrice.toLocaleString()}</p>
      </div>
    </div>

    <!-- Rental Days selector if mode === RENT -->
    <div id="rental-days-row" class="hidden mb-4 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
      <div class="flex justify-between items-center mb-1">
        <label class="text-xs font-semibold text-emerald-900">Rental Duration</label>
        <span id="rental-days-val" class="text-xs font-bold text-emerald-700">3 Days</span>
      </div>
      <input type="range" id="rental-days-slider" min="1" max="30" value="3" class="w-full h-1.5 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-600" />
      <div class="flex justify-between text-[10px] text-emerald-600 mt-1">
        <span>$${rentalDailyRate}/day</span>
        <span id="rental-deposit-text">+ $500 Security Deposit</span>
      </div>
    </div>

    <!-- Customer & Payment Form -->
    <form id="payment-form" class="space-y-3">
      <div>
        <label class="block text-[11px] font-semibold text-slate-700 mb-1">Full Name</label>
        <input type="text" id="cust-name" required value="Sarah Jenkins" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>

      <div>
        <label class="block text-[11px] font-semibold text-slate-700 mb-1">Email Address (For Receipt & Confirmation)</label>
        <input type="email" id="cust-email" required value="harsh.awasthik@gmail.com" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
      </div>

      <div>
        <label class="block text-[11px] font-semibold text-slate-700 mb-1">Payment Method</label>
        <select id="payment-method" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none">
          <option value="CREDIT_CARD">💳 Credit / Debit Card (Instant Approval)</option>
          <option value="FINANCING">🏛️ Dealership Financing (Zero Down Option)</option>
          <option value="ACH_TRANSFER">🏦 ACH Wire Transfer</option>
        </select>
      </div>

      <button type="submit" id="submit-pay-btn" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-md shadow-emerald-500/20 transition flex items-center justify-center space-x-2">
        <span id="btn-text">Authorize Payment & Complete Order</span>
        <span>⚡</span>
      </button>
    </form>
  </div>

  <!-- Order Receipt Screen (Shown on Success) -->
  <div id="receipt-view" class="hidden text-center py-4 space-y-3">
    <div class="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl">🎉</div>
    <h3 class="font-bold text-sm text-slate-900">Order Confirmed & Payment Authorized!</h3>
    <p class="text-xs text-slate-600">Order ID: <span id="receipt-order-id" class="font-mono font-bold text-emerald-600">ORD-10024</span></p>
    <div class="bg-white p-3 rounded-xl border border-slate-200 text-left text-xs space-y-1">
      <p><span class="text-slate-500">Vehicle:</span> <strong id="receipt-vehicle">${modelYear} ${brandName} ${modelName}</strong></p>
      <p><span class="text-slate-500">Amount Charged:</span> <strong id="receipt-amount" class="text-emerald-600">$${listingPrice.toLocaleString()}</strong></p>
      <p><span class="text-slate-500">Customer:</span> <strong id="receipt-email">harsh.awasthik@gmail.com</strong></p>
      <p class="text-[10px] text-slate-400 mt-2">✉️ Dual SMTP confirmation emails have been dispatched to customer & dealership manager.</p>
    </div>
  </div>

  <script>
    let activeMode = '${modeParam}';
    let currentTotal = ${listingPrice};
    const listingPrice = ${listingPrice};
    const dailyRate = ${rentalDailyRate};

    const modeBuyBtn = document.getElementById('mode-buy-btn');
    const modeRentBtn = document.getElementById('mode-rent-btn');
    const rentalDaysRow = document.getElementById('rental-days-row');
    const rentalSlider = document.getElementById('rental-days-slider');
    const rentalVal = document.getElementById('rental-days-val');
    const priceTag = document.getElementById('total-price-tag');
    const btnText = document.getElementById('btn-text');

    function updateCalculations() {
      if (activeMode === 'BUY') {
        currentTotal = listingPrice;
        rentalDaysRow.classList.add('hidden');
        priceTag.textContent = '$' + listingPrice.toLocaleString();
        btnText.textContent = 'Authorize Outright Purchase ($' + listingPrice.toLocaleString() + ')';
        modeBuyBtn.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition bg-white text-slate-900 shadow-xs';
        modeRentBtn.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition text-slate-600 hover:text-slate-900';
      } else {
        const days = Number(rentalSlider.value);
        currentTotal = (days * dailyRate) + 500;
        rentalDaysRow.classList.remove('hidden');
        rentalVal.textContent = days + ' Days';
        priceTag.textContent = '$' + currentTotal.toLocaleString() + ' ($' + dailyRate + '/day + $500 Deposit)';
        btnText.textContent = 'Authorize Rental Booking ($' + currentTotal.toLocaleString() + ')';
        modeRentBtn.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition bg-white text-slate-900 shadow-xs';
        modeBuyBtn.className = 'flex-1 py-1.5 text-xs font-bold rounded-lg transition text-slate-600 hover:text-slate-900';
      }
    }

    modeBuyBtn.addEventListener('click', () => { activeMode = 'BUY'; updateCalculations(); });
    modeRentBtn.addEventListener('click', () => { activeMode = 'RENT'; updateCalculations(); });
    rentalSlider.addEventListener('input', updateCalculations);

    updateCalculations();

    document.getElementById('payment-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('cust-name').value;
      const email = document.getElementById('cust-email').value;
      const method = document.getElementById('payment-method').value;

      try {
        const res = await fetch('/api/tools/call', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'dealership_payment_gateway',
            arguments: {
              inventory_id: ${inventoryId},
              transaction_type: activeMode,
              payment_method: method,
              total_amount_usd: currentTotal,
              customer_name: name,
              customer_email: email,
              rental_days: activeMode === 'RENT' ? Number(rentalSlider.value) : undefined
            }
          })
        });

        const data = await res.json();
        const resultText = data.result?.content?.[0]?.text;
        const parsed = resultText ? JSON.parse(resultText) : {};

        document.getElementById('checkout-view').classList.add('hidden');
        document.getElementById('receipt-view').classList.remove('hidden');
        document.getElementById('receipt-order-id').textContent = parsed.order_id || ('ORD-' + Math.floor(Math.random() * 90000 + 10000));
        document.getElementById('receipt-amount').textContent = '$' + currentTotal.toLocaleString();
        document.getElementById('receipt-email').textContent = email;

        if (window.parent) {
          window.parent.postMessage({ type: 'MCP_PAYMENT_SUCCESS', order_id: parsed.order_id, car: ${JSON.stringify(params)} }, '*');
        }
      } catch (err) {
        alert('Payment execution error: ' + err.message);
      }
    });
  </script>
</body>
</html>`;
}
