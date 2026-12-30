# City Computer — Jaipur Computer & Hardware E-Commerce

Full-stack e-commerce storefront and private owner-only admin console built for **City Computer (Jaipur, Rajasthan)**.

## Features
- **Public Storefront**: Responsive homepage, category & brand browsing, search, multi-facet filtering (category, brand, price, condition, availability, specs), sorting, pagination, and dedicated product detail pages with flexible specifications.
- **Cart & Direct Checkout**: Persistent shopping cart, stock-validated atomic checkout without online payment gateway collection, unique order numbers (`CC-YYYY-XXXXXX`), order confirmation summary, and initial `Pending` payment status.
- **Private Owner Admin Dashboard (`/admin`)**: Hidden from public navigation and footer; secured by verified Google sign-in (`email_verified == true`) and server-enforced Firestore security rules. Includes Analytics Overview, Order Management & CSV Export, Product CRUD, Inventory Adjustments & Logs, Category & Brand Management, Customer Directory, and Store Settings.
- **Jaipur SEO**: Clean URLs, dynamic `<title>`, meta descriptions, OpenGraph, Twitter Cards, `ComputerStore` & `Product` JSON-LD structured data, `/robots.txt`, and `/sitemap.xml`.
- **Notifications**: Express API endpoint `/api/notifications/order` supporting Resend or SMTP email alerts and Meta WhatsApp Business Cloud API template/text messages. Transparently reports configuration status when credentials are not set.

## Environment Variables
Copy `.env.example` to configure:
- `APP_URL` — Public site URL for canonical links, `sitemap.xml`, and admin links inside notifications.
- `OWNER_NOTIFICATION_EMAIL` — Owner email receiving new order alerts.
- `RESEND_API_KEY` / `RESEND_FROM_EMAIL` **or** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`.
- `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_OWNER_NUMBER`, `WHATSAPP_TEMPLATE_NAME` (optional approved template).
- `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` (optional unsigned image uploads in admin).

## First-Run Owner Setup
1. Visit `/admin` directly in the browser.
2. Sign in with the authorized owner Google account.
3. Click **Initialize Catalog in DB** to populate the 15 categories, 13 brands, 15 starter products, and Jaipur store settings into Firestore.

## Security Notes
Please review and audit `firestore.rules` before sharing broadly in production. Customer PII inside `orders`, `customers`, and `inventoryLogs` is strictly restricted to verified admins.
