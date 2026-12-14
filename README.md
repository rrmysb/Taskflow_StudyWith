Taskflow_StudyWith/
├── data/                     # JSON veri depoları (tasks, users, classrooms, catalog vb.)
├── logs/                     # API istek kayıtları (requests.log)
├── src/
│   ├── controllers/          # HTTP istek/yanıt denetleyicileri (TaskController.js)
│   ├── middlewares/          # Özel middleware'ler (logger.middleware.js)
│   ├── models/               # Veri modelleri (Task, Classroom, Group, BaseUser, Student, Teacher, curriculum/* vb.)
│   ├── repositories/         # JsonRepository.js (JSON okuma/yazma katmanı)
│   ├── routes/               # Express router tanımları
│   ├── services/             # İş mantığı servisleri
│   ├── app.js                # Express uygulaması ve rota bağlantıları
│   └── server.js             # Sunucu giriş noktası
├── ProjeTanıtımDokümanı.docx # Proje tanıtım dokümanı ve kapak sayfası
├── package.json
└── README.md