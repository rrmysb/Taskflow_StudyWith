# TaskFlow (StudyWith Backend)

**TaskFlow**, Node.js ve Express.js kullanılarak geliştirilmiş; katmanlı mimari ve modüler monolit yaklaşıma sahip bir REST API altyapısıdır. Görev ve proje takibini sınıf yönetimi, davet kodu (`classCode`) ile katılım, ödevlendirme, harici/kontrollü müfredat ve konu takibi, deneme/net analizi ve raporlama uçlarıyla tek bir backend çatısında birleştirir.

---

## İçindekiler
- [Kurulum Notu (Adım Adım Başlangıç)](#kurulum-notu-adım-adım-başlangıç)
- [Mimari ve Tasarım Yaklaşımı](#mimari-ve-tasarım-yaklaşımı)
- [Kullanılan Teknolojiler](#kullanılan-teknolojiler)
- [Middleware ve Veri Kalıcılığı](#middleware-ve-veri-kalıcılığı)
- [API Uç Noktaları (Endpoints)](#api-uç-noktaları-endpoints)
- [Postman ile Test](#postman-ile-test)

---

## Kurulum Notu (Adım Adım Başlangıç)

Bu bölüm, projenin sıfırdan bilgisayara indirilip bağımlılıklarının kurulması ve yerel sunucuda çalıştırılması için gereken tüm adımları içerir.

### 1. Gereksinimler (Önkoşullar)
- **Node.js** (v18 veya üzeri önerilir)
- **npm** (Node.js ile birlikte gelir)
- **Git** (Depoyu klonlamak için)
- **Postman** (API uç noktalarını test etmek için)

### 2. Projeyi İndirme
Terminali açın ve projeyi indirmek istediğiniz dizine geçerek aşağıdaki komutu çalıştırın:

```bash
git clone [https://github.com/rrmysb/Taskflow_StudyWith.git](https://github.com/rrmysb/Taskflow_StudyWith.git)
cd Taskflow_StudyWith
```

### 3. Bağımlılıkları Yükleme
Proje ana dizininde (`package.json` dosyasının bulunduğu klasörde) gerekli paketleri kurmak için aşağıdaki komutu çalıştırın:

```bash
npm install
```

### 4. Sunucuyu Çalıştırma
Bağımlılık kurulumu tamamlandıktan sonra API sunucusunu başlatmak için:

```bash
npm start
```

*(Alternatif olarak doğrudan aşağıdaki komutla da başlatabilirsiniz:)*

```bash
node src/server.js
```

Sunucu varsayılan olarak **`http://localhost:3000`** adresinde çalışmaya başlar.

### 5. Çalışma Doğrulaması
Tarayıcıdan veya Postman üzerinden `GET http://localhost:3000/` adresine istek gönderdiğinizde aşağıdaki yanıtı alıyorsanız kurulum başarıyla tamamlanmıştır:

```json
{
  "success": true,
  "app": "StudyWith API",
  "message": "StudyWith Backend servisi calisiyor"
}
```

**Not:** İlk isteklerle birlikte `data/` klasörü altında gerekli `.json` veri dosyaları ve `logs/requests.log` istek kayıt dosyası otomatik olarak oluşturulur.

---

## Mimari ve Tasarım Yaklaşımı
- **Modüler Monolit & Katmanlı Mimari:** Uygulama `routes`, `controllers`, `services`, `models`, `repositories` ve `middlewares` katmanlarına ayrılarak okunabilir, bakımı kolay ve genişletilebilir biçimde kurgulanmıştır.
- **Sıfır Sabit Veri İlkesi:** Sınav, ders, konu, alt konu, kullanıcı, sınıf, görev, ödev ve deneme kayıtları `.js` kodlarının içine gömülmez; bunun yerine kalıcı JSON veri dosyaları (`data/*.json`) ve kontrollü API / içe aktarma uçları üzerinden yönetilir.

---

## Kullanılan Teknolojiler
- **Runtime:** Node.js
- **Web Framework:** Express.js
- **Veri Saklama:** JSON Dosya Tabanlı Repository Katmanı (`JsonRepository`)
- **Loglama:** Özel Logger Middleware (`logger.middleware.js`)
- **API Testi:** Postman

---


## Middleware ve Veri Kalıcılığı
- **Logger Middleware (`src/middlewares/logger.middleware.js`):** Gelen her isteğin zaman damgasını, HTTP metodunu (`GET`, `POST`, `PUT`, `DELETE` vb.) ve yolunu (`req.originalUrl`) yakalayarak konsola ve `logs/requests.log` dosyasına yazar; log yazma hatası oluşsa bile ana istek akışını kesmez.
- **JSON Repository (`src/repositories/JsonRepository.js`):** Hedef klasör ve `.json` dosyalarının varlığını otomatik doğrular; dosya okuma ve yazma işlemlerini merkezi olarak yönetir.

---

## API Uç Noktaları (Endpoints)

| Modül | Temel Yol | İşlev Özeti |
| --- | --- | --- |
| **Sağlık Kontrolü** | `GET /` | API servisinin çalıştığını doğrular |
| **Görevler** | `/api/tasks` | Görev oluşturma, listeleme, detay, güncelleme, silme ve filtreleme (`status`, `priority`, `assignee`, `subject`) |
| **Sınıflar** | `/api/classrooms` | Sınıf oluşturma, davet kodu (`classCode`) ile katılım (`/join`), öğrenci ekleme/çıkarma, özet ve ilerleme raporu |
| **Ödevler** | `/api/assignments` | Öğretmen yetkisiyle tekil ve toplu (`/bulk-class`) ödev atama, öğrenci cevabı gönderme (`/:id/submit`), öğretmen geri bildirimi/onayı (`/:id/review`), teslim takibi (`/submissions`), güncelleme ve silme |
| **Müfredat & Çalışma** | `/api/curriculum` | Dış JSON içe aktarma (`/import`), sınav/ders/konu ekleme ve listeleme, geri sayım, konu durumu, soru/ipucu/not ve bireysel deneme kayıtları |
| **Deneme Sonuçları** | `/api/exam-results` | Deneme sonucu oluşturma (otomatik net hesabı), listeleme, filtreleme/sıralama, özet istatistik, güncelleme ve silme |
| **Raporlar** | `/api/reports` | Tamamlanan/bekleyen görev sayıları, genel sistem özeti ve öğretmen raporları |
| **Kimlik & Kullanıcı** | `/api/auth` | Öğrenci/öğretmen kayıt (`/register`), giriş (`/login`), kullanıcı listeleme/detay |
| **Gruplar & Paylaşımlar** | `/api/groups`, `/api/posts` | Çalışma grupları oluşturma/katılma/liderlik tablosu ve sınav/kategori bazlı paylaşımlar |

---

## Postman ile Test
Sunucu çalışırken (`npm start`) temel CRUD ve diğer uçları Postman ile test edebilirsiniz:

1. **Görev Oluştur (`POST http://localhost:3000/api/tasks`):**
   - Body (`raw` → `JSON`):
     ```json
     {
       "title": "API CRUD Testlerini Tamamla",
       "description": "Postman üzerinden tüm uçları doğrula",
       "priority": "high",
       "status": "pending",
       "assignee": "rumeysa"
     }
     ```
2. **Tüm Görevleri Listele:** `GET http://localhost:3000/api/tasks`
3. **Tek Görev Detayı Getir:** `GET http://localhost:3000/api/tasks/1`
4. **Görev Güncelle:** `PUT http://localhost:3000/api/tasks/1`
5. **Görev Sil:** `DELETE http://localhost:3000/api/tasks/1`
6. **Müfredat İçe Aktar:** `POST http://localhost:3000/api/curriculum/import`

---
