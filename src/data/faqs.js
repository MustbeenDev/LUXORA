/**
 * FAQ page (/faq).
 * ⚠️ Sample answers — update them to match how your store works.
 *
 * `id` of each group is also its link, e.g. /faq#shipping
 * `icon` keys map to Lucide icons in src/pages/Faq.jsx
 */
import { COUNTRIES, DELIVERY_METHODS, PAYMENT_METHODS } from './checkoutOptions';
import { SHIPPING_RATE } from './coupons';
import { FREE_SHIPPING_THRESHOLD, RETURN_DAYS } from './productDetails';
import { WARRANTY_YEARS } from './policies';
import { SUPPORT } from './siteConfig';

const days = (id) => DELIVERY_METHODS.find((method) => method.id === id).days.join('–');
const EXPRESS_PRICE = DELIVERY_METHODS.find((method) => method.id === 'express').price;
const CARD_BRANDS = PAYMENT_METHODS.find((method) => method.id === 'card').description;
const INTERNATIONAL = COUNTRIES.filter((country) => country.value !== 'PK').map((country) => country.label);

export const FAQ_GROUPS = [
  {
    id: 'orders',
    label: 'Orders & Payment',
    icon: 'orders',
    items: [
      {
        q: 'Which payment methods do you accept?',
        a: `Debit and credit cards (${CARD_BRANDS}), JazzCash, Easypaisa and Cash on Delivery.`,
      },
      {
        q: 'Is it safe to pay by card on your website?',
        a: 'Yes. Your card details go straight to our payment partner over an encrypted connection and are never stored on our site. We only keep the card brand and last four digits for your receipt.',
      },
      {
        q: 'How does paying with JazzCash or Easypaisa work?',
        a: 'Choose JazzCash or Easypaisa at checkout and enter your 11-digit mobile account number. A payment request is sent to your phone — approve it and your order is confirmed.',
      },
      {
        q: 'Can I use a discount code?',
        a: 'Yes — enter it in your cart or at checkout. One code can be used per order. New newsletter subscribers get WELCOME15 for 15% off their first order.',
      },
      {
        q: 'Do I need an account to place an order?',
        a: 'No, you can check out as a guest. With an account you can see all your orders, save addresses for faster checkout and keep your wishlist on every visit.',
      },
      {
        q: 'Can I change or cancel my order?',
        a: 'Contact us as soon as possible with your order number. We can change or cancel any order that hasn’t been dispatched yet.',
      },
    ],
  },
  {
    id: 'shipping',
    label: 'Shipping & Delivery',
    icon: 'shipping',
    items: [
      {
        q: 'How much does delivery cost?',
        a: `Standard Delivery is free on orders over $${FREE_SHIPPING_THRESHOLD} and $${SHIPPING_RATE} below that. Express Delivery is $${EXPRESS_PRICE} on any order.`,
      },
      {
        q: 'How long will my delivery take?',
        a: `Standard Delivery takes ${days('standard')} business days and Express Delivery ${days('express')} business days. Your estimated delivery window is shown at checkout and on your order confirmation.`,
      },
      {
        q: 'How can I track my order?',
        a: 'Go to the Track Order page and enter your order number with the email address you used at checkout. If you have an account, your orders are also listed under My Account → Orders.',
      },
      {
        q: 'Do you deliver outside Pakistan?',
        a: `Yes — we also ship to ${INTERNATIONAL.join(', ')}. Customs duties and import taxes may be charged by the destination country.`,
      },
      {
        q: 'Will you bring the furniture inside and set it up?',
        a: 'Yes. Our team carries large pieces to the room of your choice and takes all the packaging away. Items that need assembly come with simple instructions and every fitting you need.',
      },
    ],
  },
  {
    id: 'returns',
    label: 'Returns & Refunds',
    icon: 'returns',
    items: [
      {
        q: 'What is your return policy?',
        a: `You can return most items within ${RETURN_DAYS} days of delivery, as long as they are unused and in their original condition.`,
      },
      {
        q: 'How do I return an item?',
        a: 'Contact us with your order number and the item you want to return. We’ll confirm the return and arrange a collection from your address.',
      },
      {
        q: 'When will I get my refund?',
        a: 'Within 5–7 business days of the item passing inspection, to your original payment method. Cash on Delivery orders are refunded by bank transfer or to a JazzCash / Easypaisa account.',
      },
      {
        q: 'What if my order arrives damaged?',
        a: 'Tell us within 48 hours and send a few photos. We will repair, replace or refund the item at no cost to you.',
      },
      {
        q: 'Do your products come with a warranty?',
        a: `Yes — all furniture has a ${WARRANTY_YEARS}-year warranty against manufacturing defects in frames, joints and mechanisms.`,
      },
    ],
  },
  {
    id: 'products',
    label: 'Products & Care',
    icon: 'products',
    items: [
      {
        q: 'What materials do you use?',
        a: 'Mostly solid woods, linen, bouclé and natural stone. The materials of every piece are listed on its product page.',
      },
      {
        q: 'Will the colour match the photos?',
        a: 'We photograph every piece in natural light, but screens show colour differently and natural materials vary slightly. If you’re unsure, contact us and we’ll send more photos.',
      },
      {
        q: 'How do I look after my furniture?',
        a: 'Care instructions for each piece are on its product page under “Care & Assembly”.',
      },
      {
        q: 'Can I see your furniture in person?',
        a: `Yes — visit our showroom at ${SUPPORT.address.join(', ')}. We’re open ${SUPPORT.hours}.`,
      },
    ],
  },
  {
    id: 'account',
    label: 'My Account',
    icon: 'account',
    items: [
      {
        q: 'I forgot my password. What should I do?',
        a: 'Click “Forgot password?” on the login page and enter your email address. We’ll send you a link to choose a new password.',
      },
      {
        q: 'How do I update my details or addresses?',
        a: 'Log in and open My Account. You can edit your name, email and phone under Profile & Security, and manage your saved addresses under Addresses.',
      },
      {
        q: 'How do I unsubscribe from your emails?',
        a: 'Use the unsubscribe link at the bottom of any of our emails, or contact us and we’ll do it for you.',
      },
    ],
  },
];