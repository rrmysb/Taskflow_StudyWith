# TaskFlow (StudyWith Backend)

**TaskFlow**, Node.js ve Express.js kullanılarak geliştirilmiş; katmanlı mimari ve modüler monolit yaklaşıma sahip bir REST API altyapısıdır. Görev ve proje takibini sınıf yönetimi, davet kodu (`classCode`) ile katılım, ödevlendirme, harici/kontrollü müfredat ve konu takibi, deneme/net analizi ve raporlama uçlarıyla tek bir backend çatısında birleştirir.

---

## İçindekiler
- [Kurulum Notu (Adım Adım Başlangıç)](#kurulum-notu-adım-adım-başlangıç)
- [Mimari ve Tasarım Yaklaşımı](#mimari-ve-tasarım-yaklaşımı)
- [Kullanılan Teknolojiler](#kullanılan-teknolojiler)
- [Klasör Yapısı](#klasör-yapısı)
- [Middleware ve Veri Kalıcılığı](#middleware-ve-veri-kalıcılığı)
- [API Uç Noktaları (Endpoints)](#api-uç-noktaları-endpoints)
- [Postman ile Test](#postman-ile-test)
- [Teslim İçeriği](#teslim-içeriği)

---

## Kurulum Notu (Adım Adım Başlangıç)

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