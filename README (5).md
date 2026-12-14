# Bitanemmmm – İlk Sürüm

Bu sürüm, uygulamanın sorunsuz şekilde açılması ve temel özelliklerin kullanılabilmesi için sadeleştirilmiştir.

## İçerik
- Giriş ekranı olmadan açılış
- Ana sayfa ve aşk mesajları
- Sohbet arayüzü (bu sürümde cihaz içi kayıt)
- Beslenme ve spor kayıtları
- Takvim, anılar (metin), mektuplar ve hatırlatmalar
- JSON yedek alma ve geri yükleme

## İlk sürümde ertelenenler
- Firebase / iki telefon arasında canlı eşitleme
- Fotoğraf yükleme
- Telefon kapalıyken bildirim gönderme

Kayıtlar tarayıcının localStorage alanında tutulur. Tarayıcı verilerini temizlemeden önce Ayarlar bölümünden yedek alın. Bu sürümde diğer telefona otomatik veri aktarımı yoktur; JSON yedek dosyası elle taşınabilir.

## Kurulum
```bash
npm install
npm run dev
```

Yayın öncesi kontrol:
```bash
npm run build
```
