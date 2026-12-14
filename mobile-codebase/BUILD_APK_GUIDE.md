# Mwongozo wa Kutengeneza Android APK (React Native + PHP + MySQL)

## Hatua ya 1: Kuandaa PHP na MySQL (Kwenye Kompyuta)
1. Pakua na uwashe **XAMPP** au **Laragon** (washa Apache na MySQL).
2. Fungua `http://localhost/phpmyadmin`:
   - Tengeneza database mpya au import moja kwa moja `mysql/schema.sql`.
   - Kisha import `mysql/seed.sql` kupata bidhaa na akaunti za majaribio (PIN: `1234` Mmiliki, `1111` Mfanyakazi).
3. Copy folda la `php-backend/` liweke ndani ya `C:\xampp\htdocs\dukasmart\`.
4. Jaribu kufungua `http://localhost/dukasmart/api/products.php` kwenye browser — utaona orodha ya bidhaa (JSON).

## Hatua ya 2: Kuunganisha Simu ya Android na React Native
1. Kwenye `react-native/src/services/offlineDb.js`, badilisha `PHP_API_BASE` iwe IP ya kompyuta yako kwenye Wi-Fi (mfano `http://192.168.1.50/dukasmart/api`).
2. Weka Node.js (v18+) na Android Studio kwenye kompyuta yako.
3. Tengeneza project ya Android kwa haraka:
   ```bash
   npx @react-native-community/cli init DukaSmartMobile
   ```
   Kisha copy `App.js`, `index.js`, `app.json`, na `src/` kutoka `react-native/` kwenda kwenye project hiyo mpya.
4. Unganisha simu yako ya Android kwa USB (washa **USB Debugging**), au fungua Android Emulator, kisha endesha:
   ```bash
   npm install @react-native-async-storage/async-storage @react-native-community/netinfo react-native-sqlite-storage
   npx react-native run-android
   ```
5. Kutengeneza faili la `.apk` la kusambaza kwenye simu zingine:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   Faili la APK litapatikana kwenye: `android/app/build/outputs/apk/release/app-release.apk`. Litume kwenye simu yako na u-install!
