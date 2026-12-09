/**
 * Policy pages: /policies/privacy, /policies/terms, /policies/shipping, /policies/returns, /policies/cookies
 *
 * ⚠️ Sample text for a template store. Have it checked by a lawyer and change it to match
 *    how your business really works before going live.
 *
 * Prices, delivery times and the return window are read from the shop settings,
 * so they stay in sync with the cart and checkout.
 *
 * Section `blocks`:
 *   'text'                         → paragraph
 *   { list: [...] }                → bullet list
 *   { list: [...], ordered: true } → numbered list
 */
import { COUNTRIES, DELIVERY_METHODS, PAYMENT_METHODS } from './checkoutOptions';
import { SHIPPING_RATE } from './coupons';
import { FREE_SHIPPING_THRESHOLD, RETURN_DAYS } from './productDetails';
import { BRAND, SUPPORT } from './siteConfig';

const money = (value) => `$${value}`;
const days = (id) => DELIVERY_METHODS.find((method) => method.id === id).days.join('–');
const EXPRESS_PRICE = DELIVERY_METHODS.find((method) => method.id === 'express').price;
const INTERNATIONAL = COUNTRIES.filter((country) => country.value !== 'PK').map((country) => country.label);
const CARD_BRANDS = PAYMENT_METHODS.find((method) => method.id === 'card').description;
const CONTACT_LINE = `Email ${SUPPORT.email} or call ${SUPPORT.phone} (${SUPPORT.hours}).`;

export const WARRANTY_YEARS = 2;

export const POLICIES = [
  {
    slug: 'shipping',
    title: 'Shipping Policy',
    summary: 'Where we deliver, how long it takes and what it costs.',
    updated: '2026-11-01',
    sections: [
      {
        id: 'delivery-options',
        heading: 'Delivery options & costs',
        blocks: [
          {
            list: [
              `Standard Delivery — ${days('standard')} business days. Free on orders over ${money(FREE_SHIPPING_THRESHOLD)}, otherwise ${money(SHIPPING_RATE)}.`,
              `Express Delivery — ${days('express')} business days. ${money(EXPRESS_PRICE)} on any order.`,
            ],
          },
          'Free-delivery codes apply to Standard Delivery. Your estimated delivery window is shown at checkout and on your order confirmation.',
        ],
      },
      {
        id: 'where-we-deliver',
        heading: 'Where we deliver',
        blocks: [
          'We deliver to every province of Pakistan, including Gilgit-Baltistan and Azad Jammu & Kashmir.',
          `We also ship to ${INTERNATIONAL.join(', ')}.`,
        ],
      },
      {
        id: 'processing',
        heading: 'Order processing',
        blocks: [
          'Orders placed before 2:00 PM (Monday to Saturday) are prepared the same day. Orders placed later, on Sundays or on public holidays are prepared the next working day.',
          'JazzCash and Easypaisa orders are prepared once the payment request on your phone has been approved.',
        ],
      },
      {
        id: 'tracking',
        heading: 'Tracking your order',
        blocks: [
          'You’ll receive an email with your order number as soon as your order is placed, and another when it ships.',
          'You can check the status at any time on our Track Order page using your order number and the email address you used at checkout.',
        ],
      },
      {
        id: 'delivery-day',
        heading: 'On delivery day',
        blocks: [
          {
            list: [
              'Our delivery team will call you before arriving.',
              'Someone aged 18 or over needs to be at the address to receive the order.',
              'Large pieces are carried to the room of your choice and we take the packaging away with us.',
              'Please check your items before signing. If anything is damaged, note it on the delivery slip.',
            ],
          },
        ],
      },
      {
        id: 'international',
        heading: 'International orders',
        blocks: [
          'Orders shipped outside Pakistan may be charged customs duties and import taxes by the destination country. These are paid by the recipient and are not included in our prices.',
          'Customs checks can add a few days to the delivery time.',
        ],
      },
      {
        id: 'damaged-items',
        heading: 'Damaged or missing items',
        blocks: [
          `Tell us within 48 hours of delivery and include photos of the item and its packaging. We will repair, replace or refund it at no cost to you. ${CONTACT_LINE}`,
        ],
      },
    ],
  },
  {
    slug: 'returns',
    title: 'Returns & Refunds',
    summary: `Changed your mind? You have ${RETURN_DAYS} days to return it.`,
    updated: '2026-11-01',
    sections: [
      {
        id: 'return-window',
        heading: `${RETURN_DAYS}-day returns`,
        blocks: [
          `You can return most items within ${RETURN_DAYS} days of delivery. Items must be unused, in their original condition and, where possible, in their original packaging.`,
        ],
      },
      {
        id: 'how-to-return',
        heading: 'How to start a return',
        blocks: [
          {
            ordered: true,
            list: [
              'Contact us with your order number and the item you’d like to return.',
              'We’ll confirm the return and arrange a collection from your address.',
              'Pack the item securely — our team can help with large pieces.',
              'Once the item reaches us and passes inspection, we send your refund.',
            ],
          },
        ],
      },
      {
        id: 'non-returnable',
        heading: 'Items that can’t be returned',
        blocks: [
          {
            list: [
              'Made-to-order or personalised pieces.',
              'Items marked “Final Sale”.',
              'Items damaged after delivery through misuse or improper care.',
              'Gift cards.',
            ],
          },
        ],
      },
      {
        id: 'return-costs',
        heading: 'Return costs',
        blocks: [
          'Returns are free if an item is faulty, damaged on arrival or not what you ordered.',
          `For change-of-mind returns, a collection fee of ${money(SHIPPING_RATE)} per order is taken from your refund.`,
        ],
      },
      {
        id: 'refunds',
        heading: 'Refunds',
        blocks: [
          'Refunds are made within 5–7 business days of the item passing inspection, to your original payment method:',
          {
            list: [
              'Debit / credit card — back to the same card. Your bank may take a few extra days to show it.',
              'JazzCash / Easypaisa — back to the same mobile account.',
              'Cash on Delivery — by bank transfer or to a JazzCash / Easypaisa account of your choice.',
            ],
          },
          'Delivery charges are refunded only when the item was faulty or not what you ordered.',
        ],
      },
      {
        id: 'exchanges',
        heading: 'Exchanges',
        blocks: [
          'Would you prefer a different finish or size? Contact us and we’ll arrange the exchange, or return the item for a refund and place a new order.',
        ],
      },
      {
        id: 'warranty',
        heading: `${WARRANTY_YEARS}-year warranty`,
        blocks: [
          `All furniture comes with a ${WARRANTY_YEARS}-year warranty against manufacturing defects in frames, joints and mechanisms.`,
          'The warranty does not cover normal wear and tear, fabric pilling, fading from direct sunlight, or damage caused by misuse or improper cleaning.',
        ],
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    summary: 'What personal information we collect and how we look after it.',
    updated: '2026-11-01',
    sections: [
      {
        id: 'information-we-collect',
        heading: 'Information we collect',
        blocks: [
          'We only collect the information we need to run the shop and look after your orders:',
          {
            list: [
              'Contact details — your name, email address and phone number when you place an order, create an account, subscribe or contact us.',
              'Delivery addresses — for your orders and, if you choose, your saved address book.',
              'Order history and wishlist — so you can see past orders and saved pieces.',
              'Payment details — card payments are handled by our payment partner. We only keep the card brand and last four digits for your receipt. For JazzCash and Easypaisa we keep the mobile number the payment request was sent to.',
              'Technical information — such as browser type and the pages you visit, to keep the site working and improve it.',
            ],
          },
        ],
      },
      {
        id: 'how-we-use-it',
        heading: 'How we use your information',
        blocks: [
          {
            list: [
              'To process, deliver and support your orders, and send order updates.',
              'To manage your account, saved addresses and wishlist.',
              'To answer your questions and requests.',
              'To send newsletters and offers — only if you subscribed. You can unsubscribe at any time.',
              'To prevent fraud and meet our legal obligations.',
            ],
          },
        ],
      },
      {
        id: 'sharing',
        heading: 'Who we share it with',
        blocks: [
          'We never sell your personal information. We only share what is needed with:',
          {
            list: [
              'Delivery partners — your name, address and phone number.',
              'Payment providers — to take and refund payments.',
              'Service providers who host our website and send our emails, under contract.',
              'Authorities, when the law requires it.',
            ],
          },
        ],
      },
      {
        id: 'security',
        heading: 'Security & how long we keep it',
        blocks: [
          'Our website uses an encrypted (HTTPS) connection, passwords are stored in hashed form and access to customer data is limited to staff who need it.',
          'We keep order records for as long as needed for accounting and legal reasons, and account details until you ask us to delete your account.',
        ],
      },
      {
        id: 'your-rights',
        heading: 'Your rights',
        blocks: [
          'You can ask us to show, correct or delete the personal information we hold about you, or to stop sending you marketing emails. You can update most details yourself under My Account.',
        ],
      },
      {
        id: 'cookies',
        heading: 'Cookies',
        blocks: [
          'We use cookies and similar browser storage to keep your cart, wishlist and sign-in working. Our Cookie Policy explains this in more detail and lets you choose which optional cookies you allow.',
        ],
      },
      {
        id: 'contact',
        heading: 'Contact us',
        blocks: [`Questions about your privacy? ${CONTACT_LINE}`],
      },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms & Conditions',
    summary: `The terms that apply when you shop with ${BRAND.copyrightName}.`,
    updated: '2026-11-01',
    sections: [
      {
        id: 'about-these-terms',
        heading: 'About these terms',
        blocks: [
          `These terms apply to every order placed on the ${BRAND.copyrightName} website. By using the site or placing an order, you agree to them. Please read them together with our Shipping, Returns and Privacy policies.`,
        ],
      },
      {
        id: 'orders',
        heading: 'Orders',
        blocks: [
          'After you place an order we send a confirmation email. This confirms we have received your order; the contract is made when your order is dispatched.',
          'We may cancel an order — with a full refund — if an item is no longer available, if there is an obvious pricing error, or if we suspect fraud.',
        ],
      },
      {
        id: 'prices-and-payment',
        heading: 'Prices & payment',
        blocks: [
          'Prices are shown in US dollars. Delivery charges are shown in the cart and at checkout before you pay.',
          'We accept:',
          {
            list: [
              `Debit / credit cards — ${CARD_BRANDS}.`,
              'JazzCash and Easypaisa — your order is confirmed once you approve the payment request.',
              'Cash on Delivery — please have the exact amount ready when your order arrives.',
            ],
          },
        ],
      },
      {
        id: 'discount-codes',
        heading: 'Discount codes',
        blocks: [
          'Only one discount code can be used per order. Codes cannot be exchanged for cash, may need a minimum spend and may expire.',
        ],
      },
      {
        id: 'product-information',
        heading: 'Product information',
        blocks: [
          'We describe and photograph our products as accurately as we can. Natural materials such as wood, stone and linen vary in grain and colour, so every piece is slightly different. Dimensions are approximate (±2 cm), and colours can look different on different screens.',
        ],
      },
      {
        id: 'delivery-returns',
        heading: 'Delivery, returns & warranty',
        blocks: [
          `Delivery is covered by our Shipping Policy. You can return most items within ${RETURN_DAYS} days as described in our Returns & Refunds policy, and furniture has a ${WARRANTY_YEARS}-year warranty against manufacturing defects.`,
        ],
      },
      {
        id: 'accounts',
        heading: 'Your account',
        blocks: [
          'Please keep your password private. We may suspend accounts that are used for fraud or misuse of the site.',
        ],
      },
      {
        id: 'liability',
        heading: 'Our liability',
        blocks: [
          'Nothing in these terms limits rights you have by law. We are not responsible for losses that were not foreseeable when your order was placed.',
        ],
      },
      {
        id: 'law-and-changes',
        heading: 'Governing law & changes',
        blocks: [
          'These terms are governed by the laws of Pakistan. We may update them from time to time; the version on this page when you place your order is the one that applies.',
          `Questions? ${CONTACT_LINE}`,
        ],
      },
    ],
  },
  {
    slug: 'cookies',
    title: 'Cookie Policy',
    summary: 'How we use cookies and browser storage, and how to change your choices.',
    updated: '2026-11-01',
    showCookieSettings: true,
    sections: [
      {
        id: 'what-are-cookies',
        heading: 'What are cookies?',
        blocks: [
          'Cookies are small files a website saves in your browser. We also use similar browser storage. They let the site remember things between visits — like what’s in your cart.',
        ],
      },
      {
        id: 'how-we-use-cookies',
        heading: 'How we use them',
        blocks: [
          {
            list: [
              'Essential — keep your cart, wishlist, recently viewed items, sign-in and checkout working. These are always on.',
              'Analytics — help us understand which pages are useful so we can improve the site.',
              'Marketing — let us show you relevant offers on other websites.',
            ],
          },
        ],
      },
      {
        id: 'managing-cookies',
        heading: 'Managing your choices',
        blocks: [
          'Use the settings below to choose which optional cookies you allow. You can change your mind at any time. You can also delete cookies in your browser settings — if you block essential ones, your cart and sign-in will stop working.',
        ],
      },
    ],
  },
];

export const getPolicy = (slug) => POLICIES.find((policy) => policy.slug === slug) ?? null;