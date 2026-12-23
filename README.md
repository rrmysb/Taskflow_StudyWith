
# TaskFlow (StudyWith Backend)

TaskFlow, öğrencilerin ve öğretmenlerin görev, proje, sınıf, ödev ve sınav süreçlerini yönetebilmesi için geliştirilmiş Node.js ve Express.js tabanlı bir REST API projesidir.

Proje, katmanlı mimari ve modüler monolit yaklaşımıyla geliştirilmiştir.

## Kullanılan Teknolojiler

- Node.js
- Express.js
- JavaScript
- JSON tabanlı veri yönetimi
- REST API

## Kurulum ve Çalıştırma

### Gereksinimler

- Node.js
- npm

### 1. Projeyi Klonlayın

```bash
git clone https://github.com/rrmysb/Taskflow_StudyWith.git
```

### 2. Proje Klasörüne Girin

```bash
cd Taskflow_StudyWith
```

### 3. Bağımlılıkları Yükleyin

```bash
npm install
```

### 4. Sunucuyu Başlatın

```bash
npm start
```

Sunucu varsayılan olarak aşağıdaki adres üzerinden çalışır:

`http://localhost:3000`

Geliştirme modunda çalıştırmak için:

```bash
npm run dev
```

## API Kontrolü

Sunucunun çalıştığını doğrulamak için aşağıdaki endpoint kullanılabilir:

**GET /**

Başarılı yanıt örneği:

```json
{
  "success": true,
  "app": "StudyWith API",
  "message": "StudyWith Backend servisi calisiyor"
}
```

## Proje Özellikleri

- **Görev Yönetimi:** Görev oluşturma, listeleme, güncelleme, silme ve filtreleme.
- **Sınıf Yönetimi:** Sınıf oluşturma, sınıfa katılma ve öğrenci takibi.
- **Ödev Yönetimi:** Ödev atama, teslim etme ve değerlendirme.
- **Müfredat Yönetimi:** Ders, konu ve sınav takibi.
- **Sınav Analizi:** Sınav sonuçları, net hesaplama ve istatistikler.
- **Raporlama:** Görev, sınıf ve öğretmen raporları.
- **Kullanıcı Yönetimi:** Öğrenci ve öğretmen kayıt/giriş işlemleri.
- **Çalışma Grupları ve Gönderiler:** Grup ve paylaşım işlemleri.

## Mimari Yapı

Proje, sorumlulukların ayrıldığı katmanlı bir yapıya sahiptir:

- `routes`: API endpoint tanımlamaları
- `controllers`: HTTP istek ve yanıt yönetimi
- `services`: İş mantığı
- `models`: Veri modelleri
- `repositories`: Veri okuma ve yazma işlemleri
- `middlewares`: Ara katman işlemleri

## Veri Yönetimi ve Logger

Proje, JSON dosyaları üzerinden veri yönetimi gerçekleştirir. `JsonRepository` yapısı gerekli veri klasörlerinin ve dosyalarının oluşturulmasını, okunmasını ve güncellenmesini yönetir.

Logger Middleware, gelen HTTP isteklerinin zaman bilgisini, metodunu ve endpoint adresini konsola ve `logs/requests.log` dosyasına kaydeder.

## API Testleri

API endpoint'leri Postman kullanılarak test edilmiştir. CRUD işlemlerine ve diğer modüllere ait test ekran görüntüleri proje içerisindeki ilgili klasörlerde bulunmaktadır.
