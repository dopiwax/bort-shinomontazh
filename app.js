'use strict';

const vehicles = {
  car: { label: 'Легковой', surcharge: 0 },
  crossover: { label: 'Кроссовер', surcharge: 600 },
  suv: { label: 'Внедорожник', surcharge: 1100 },
};
const pricesByDiameter = {
  14: 2600, 15: 2900, 16: 3200, 17: 3500,
  18: 3900, 19: 4400, 20: 4900, 21: 5400,
};
const services = {
  seasonal: { name: 'Сезонный шиномонтаж', priced: true },
  balance: { name: 'Балансировка', priced: false },
  repair: { name: 'Ремонт прокола', priced: false },
};

const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});
const controls = document.querySelector('.controls');
const priceTotal = document.querySelector('#price-total');
const estimateSelection = document.querySelector('#estimate-selection');

function quote() {
  const vehicle = vehicles[controls.querySelector('[name="vehicle"]:checked').value];
  const rim = controls.querySelector('[name="rim"]:checked').value;
  return {
    vehicle, rim,
    total: currency.format(pricesByDiameter[rim] + vehicle.surcharge),
  };
}

function renderPrice() {
  const selection = quote();
  estimateSelection.textContent = `${selection.vehicle.label} · R${selection.rim}`;
  priceTotal.textContent = selection.total;
}

function restorePrice() {
  const params = new URLSearchParams(location.search);
  for (const name of ['vehicle', 'rim']) {
    const selected = [...controls.querySelectorAll(`[name="${name}"]`)]
      .find((input) => input.value === params.get(name));
    if (selected) selected.checked = true;
  }
  renderPrice();
}

controls.addEventListener('change', () => {
  renderPrice();
  const url = new URL(location.href);
  for (const name of ['vehicle', 'rim']) {
    url.searchParams.set(name, controls.querySelector(`[name="${name}"]:checked`).value);
  }
  try { history.replaceState(null, '', url); } catch {}
});
restorePrice();

const nav = document.querySelector('#nav');
const menu = document.querySelector('.menu-toggle');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || menu.getAttribute('aria-expanded') !== 'true') return;
  setMenu(false);
  const heading = document.querySelector(link.hash + ' h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const dialog = document.querySelector('#booking');
const form = document.querySelector('#booking-form');
const days = document.querySelector('#booking-days');
const times = document.querySelector('#booking-times');
const success = document.querySelector('#booking-success');
const confirmation = document.querySelector('#confirmation-title');
const schedule = [
  ['09:30', '11:00', '14:30'],
  ['10:00', '12:30', '17:00'],
  ['11:30', '15:00', '18:30'],
];
let slots = [];
let service = services.seasonal;

function demoSlots() {
  const moscow = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow', year: 'numeric', month: 'numeric', day: 'numeric',
  });
  const date = Object.fromEntries(moscow.formatToParts(new Date()).map(({type, value}) => [type, value]));
  const short = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  });
  const full = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  });
  return schedule.map((times, index) => {
    const day = new Date(Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day) + index + 1));
    return { label: short.format(day), long: full.format(day), times };
  });
}

function choices(group, name, options) {
  group.replaceChildren(...options.map((option, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = String(index);
    input.checked = index === 0;
    const text = document.createElement('span');
    text.textContent = option;
    label.append(input, text);
    return label;
  }));
}

function openBooking(key) {
  service = services[key] ?? services.seasonal;
  const selection = quote();
  slots = demoSlots();
  choices(days, 'day', slots.map((slot) => slot.label));
  choices(times, 'time', slots[0].times);
  document.querySelector('#booking-service').textContent = service.name;
  const summary = `${selection.vehicle.label} · R${selection.rim}`;
  document.querySelector('#booking-details').textContent = service.priced
    ? `${summary} · ${selection.total} за комплект`
    : `${summary} · цена после осмотра`;
  form.hidden = false;
  success.hidden = true;
  dialog.showModal();
}

for (const button of document.querySelectorAll('[data-book]')) {
  button.addEventListener('click', () => openBooking(button.dataset.book));
}
days.addEventListener('change', (event) => {
  choices(times, 'time', slots[Number(event.target.value)].times);
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const state = new FormData(form);
  const day = slots[Number(state.get('day'))];
  const time = day.times[Number(state.get('time'))];
  document.querySelector('#confirmation-info').textContent = `${service.name} · ${day.long}, ${time}`;
  form.hidden = true;
  success.hidden = false;
  confirmation.focus();
});
for (const button of dialog.querySelectorAll('.close-dialog, .finish')) {
  button.addEventListener('click', () => dialog.close());
}
dialog.addEventListener('click', (event) => {
  if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dialog.close();
});
