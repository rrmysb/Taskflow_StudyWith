class Post {
  constructor({
    id,
    title,
    content,
    category = 'soru-fikir', // 'soru-fikir' | 'osym-verisi' | 'strateji'
    examType = null,
    accessLevel = 'free',    // 'free' | 'premium'
    authorUsername = '',
    authorRole = 'student',  // 'student' | 'teacher'
    likes = 0,
    createdAt = new Date().toISOString()
  }) {
    this.id = id;
    this.title = String(title || '').trim();
    this.content = String(content || '').trim();
    this.category = category;
    this.examType = examType ? String(examType).trim().toUpperCase() : null;
    this.accessLevel = accessLevel;
    this.authorUsername = String(authorUsername || '').trim();
    this.authorRole = authorRole;
    this.likes = Number(likes) || 0;
    this.createdAt = createdAt;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      content: this.content,
      category: this.category,
      examType: this.examType,
      accessLevel: this.accessLevel,
      authorUsername: this.authorUsername,
      authorRole: this.authorRole,
      likes: this.likes,
      createdAt: this.createdAt
    };
  }
}

class PostService {
  constructor(postRepository) {
    this.postRepository = postRepository;
  }

  generateId(posts = []) {
    if (!Array.isArray(posts) || posts.length === 0) return 1;
    return Math.max(...posts.map((p) => Number(p.id) || 0)) + 1;
  }

  getAllPosts(filters = {}) {
    let posts = [...this.postRepository.readAll()];

    if (filters.examType) {
      const t = String(filters.examType).trim().toUpperCase();
      posts = posts.filter((p) => String(p.examType || '').toUpperCase() === t);
    }

    if (filters.category) {
      const c = String(filters.category).trim().toLowerCase();
      posts = posts.filter((p) => String(p.category || '').toLowerCase() === c);
    }

    return posts;
  }

  getPostById(id) {
    const posts = this.postRepository.readAll();
    return posts.find((p) => Number(p.id) === Number(id)) || null;
  }

  createPost(data = {}) {
    const posts = this.postRepository.readAll();
    const post = new Post({
      id: this.generateId(posts),
      title: data.title,
      content: data.content,
      category: data.category || 'soru-fikir',
      examType: data.examType || null,
      accessLevel: data.accessLevel || 'free',
      authorUsername: data.authorUsername || '',
      authorRole: data.authorRole || 'student',
      likes: data.likes || 0,
      createdAt: new Date().toISOString()
    });

    const json = post.toJSON();
    posts.push(json);
    this.postRepository.writeAll(posts);
    return json;
  }

  likePost(id) {
    const posts = this.postRepository.readAll();
    const idx = posts.findIndex((p) => Number(p.id) === Number(id));
    if (idx === -1) return null;

    const currentLikes = Number(posts[idx].likes) || 0;
    posts[idx] = {
      ...posts[idx],
      likes: currentLikes + 1
    };
    this.postRepository.writeAll(posts);
    return posts[idx];
  }
}

module.exports = PostService;