const unitPrice = 18_900;
const maxQuantity = 99;
const cartKey = 'biteme:gororong-catnip-spray';
const formatNumber = new Intl.NumberFormat('ko-KR');
const formatPrice = (amount) => `${formatNumber.format(amount)}원`;

const minus = document.getElementById('minus');
const plus = document.getElementById('plus');
const quantityDisplay = document.getElementById('quantity');
const totalQuantity = document.getElementById('total-quantity');
const totalPrice = document.getElementById('total-price');
const toast = document.getElementById('toast');
const orderDialog = document.getElementById('order-dialog');
const purchase = document.querySelector('.purchase');
const purchaseCard = purchase.querySelector('.purchase-card');
const quantitySheet = document.getElementById('quantity-sheet');
const sheetSelection = document.getElementById('quantity-sheet-selection');
const sheetConfirm = document.getElementById('quantity-sheet-confirm');
const sheetHandle = document.getElementById('quantity-sheet-handle');
const mobilePurchase = window.matchMedia('(max-width: 767px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function syncPurchaseHeight() {
  const { height } = purchase.getBoundingClientRect();
  document.documentElement.style.setProperty('--purchase-height', `${height}px`);
}

syncPurchaseHeight();
new ResizeObserver(syncPurchaseHeight).observe(purchase, { box: 'border-box' });

let quantity = 1;
let cartQuantity = 0;
let toastTimer;
let sheetAction;
let sheetDragStart;
let sheetClosingAnimation;

try {
  const saved = Number(localStorage.getItem(cartKey));
  if (Number.isSafeInteger(saved) && saved > 0) {
    cartQuantity = Math.min(saved, maxQuantity);
  }
} catch {
  // The cart can still be used during this visit if browser storage is blocked.
}

function changeQuantity(delta) {
  quantity = Math.max(1, Math.min(quantity + delta, maxQuantity));
  quantityDisplay.textContent = quantity;
  totalQuantity.textContent = quantity;
  totalPrice.textContent = formatPrice(unitPrice * quantity);
  minus.disabled = quantity === 1;
  plus.disabled = quantity === maxQuantity;
}

function showToast(message) {
  toast.textContent = message;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toast.textContent = ''; }, 4500);
}

minus.addEventListener('click', () => changeQuantity(-1));
plus.addEventListener('click', () => changeQuantity(1));

function addToCart() {
  const added = Math.min(quantity, maxQuantity - cartQuantity);
  if (added === 0) {
    showToast(`장바구니에는 최대 ${maxQuantity}개까지 담을 수 있어요.`);
    return;
  }

  cartQuantity += added;
  const message = `${added}개를 담았어요. 장바구니에 총 ${cartQuantity}개가 있어요.`;

  try {
    localStorage.setItem(cartKey, String(cartQuantity));
    showToast(message);
  } catch {
    showToast(`${message} 이 페이지를 닫으면 장바구니가 비워져요.`);
  }
}

function showOrder() {
  document.getElementById('order-quantity').textContent = `${quantity}개`;
  document.getElementById('order-price').textContent = formatPrice(unitPrice * quantity);
  orderDialog.showModal();
}

function openPurchase(action, label, buttonClass) {
  if (!mobilePurchase.matches) {
    action();
    return;
  }

  sheetAction = action;
  sheetConfirm.textContent = label;
  sheetConfirm.className = buttonClass;
  sheetSelection.append(purchaseCard);
  quantitySheet.showModal();
}

function closeQuantitySheet(afterClose) {
  if (!quantitySheet.open || sheetClosingAnimation) return;

  if (reducedMotion.matches) {
    quantitySheet.close();
    afterClose?.();
    return;
  }

  const start = getComputedStyle(quantitySheet).transform;
  quantitySheet.classList.add('is-closing');
  const animation = quantitySheet.animate(
    [{ transform: start }, { transform: 'translateY(100%)' }],
    { duration: 220, easing: 'ease-in', fill: 'forwards' }
  );
  sheetClosingAnimation = animation;

  const finish = () => {
    quantitySheet.close();
    animation.cancel();
    quantitySheet.classList.remove('is-closing');
    sheetClosingAnimation = undefined;
    afterClose?.();
  };
  animation.finished.then(finish, finish);
}

document.getElementById('buy').addEventListener('click', () => {
  openPurchase(showOrder, '구매하기', 'buy-button');
});

document.getElementById('cart').addEventListener('click', () => {
  openPurchase(addToCart, '장바구니 담기', 'cart-button');
});

sheetConfirm.addEventListener('click', () => {
  closeQuantitySheet(sheetAction);
});

sheetHandle.form.addEventListener('submit', (event) => {
  event.preventDefault();
  closeQuantitySheet();
});

quantitySheet.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeQuantitySheet();
});

quantitySheet.addEventListener('close', () => {
  if (!quantitySheet.open) purchase.prepend(purchaseCard);
});

quantitySheet.addEventListener('click', (event) => {
  if (event.target === quantitySheet && event.clientY < quantitySheet.getBoundingClientRect().top) {
    closeQuantitySheet();
  }
});

mobilePurchase.addEventListener('change', ({ matches }) => {
  if (matches || !quantitySheet.open) return;
  if (sheetClosingAnimation) sheetClosingAnimation.finish();
  else quantitySheet.close();
});

sheetHandle.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  sheetDragStart = event.clientY;
  sheetHandle.setPointerCapture(event.pointerId);
});

sheetHandle.addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  if (sheetDragStart !== undefined && event.clientY - sheetDragStart > 35) closeQuantitySheet();
  sheetDragStart = undefined;
});

sheetHandle.addEventListener('pointercancel', () => {
  sheetDragStart = undefined;
});
