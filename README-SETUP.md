# Nirakar Satguru — ReactJS Admin Panel (Production Ready)

यह ReactJS + Vite Admin Panel आपके `kids-events-backend-complete` (`/api/v1`) के साथ सीधे काम करने के लिए बनाया गया है।

## 1. Local Development शुरू करें

```bash
npm install
npm run dev
```
*(डिफ़ॉल्ट रूप से `/api` रिक्वेस्ट `http://localhost:5000` पर proxy होती है — ज़रूरत हो तो `vite.config.js` में पोर्ट बदलें।)*

## 2. Auth Endpoints की सेटिंग

`.env.staging` और `.env.production` में अपने मौजूदा Auth रूट्स के अनुसार पाथ सेट करें:
- `VITE_AUTH_LOGIN_PATH=/auth/login` (या यदि आपके बैकएंड में `/login` है तो `/login` कर दें)
- `VITE_AUTH_REGISTER_PATH=/auth/register`
- `VITE_AUTH_ME_PATH=/auth/me`

## 3. Staging (`staging.nirakarsatguru.org`) पर Build और Deploy

```bash
npm run build:staging
```
इसके बाद `dist/` फ़ोल्डर की सभी फ़ाइलें EC2 पर `/var/www/staging.nirakarsatguru.org/html/` में अपलोड करें।

## 4. Production (`admin.nirakarsatguru.org`) पर Build और Deploy

```bash
npm run build:production
```
इसके बाद `dist/` फ़ोल्डर की सभी फ़ाइलें EC2 पर `/var/www/admin.nirakarsatguru.org/html/` में अपलोड करें।

## शामिल मॉड्यूल (All 12 Requirements)
1. **Admin Login & Register** (Role guard + Rate-limit handling + Validation)
2. **Admin Dashboard** (Total Active Events, Registrations breakdown, Revenue/Payments breakdown, Recent lists)
3. **Event Management** (Create, Edit, Publish, Registration Closed, Completed, Archive)
4. **Game Management** (Event के अंदर Games जोड़ना/एडिट करना, Fee, Age Groups `8-12` / `13-17`, Capacity, Active status)
5. **Child & Guardian Registration** (Admin desk से नया Registration बनाना + लिस्टिंग, सर्च और डिटेल व्यू)
6. **Age Validation (`8-12` & `13-17`)** (Date of Birth से ऑटोमैटिक उम्र और Age Group की गणना)
7. **Game Selection Limit (Max 3 Games)** (Event की `maxGamesPerChild` सीमा के अनुसार सख्त वैलिडेशन)
8. **Payment Management** (Dummy Payment Order बनाना, Payment Ledger देखना, और Reason के साथ Manual Verification)
9. **Approval Workflow** (Approve, Reject, Cancel + Admin Note)
10. **Check-in Desk** (Check-in Code से वन-टाइम एंट्री वेरिफिकेशन)
11. **CSV Reports** (Registrations CSV और Payments CSV डायरेक्ट डाउनलोड)
12. **Audit Logs & Security** (किस Admin ने कब क्या बदलाव किया + 401/403/429 सुरक्षा हैंडलिंग)
