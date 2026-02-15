const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { buildSchema } = require('graphql');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const app = express();

// قاعدة بيانات مؤقتة في الذاكرة (JSON)
let users = [];
let posts = [];

// كلمة السر الادمن مشفرة
const plainAdminPassword = "Mon@1234!";
let hashedAdminPassword;
bcrypt.hash(plainAdminPassword, 10, (err, hash) => {
  if(err) throw err;
  hashedAdminPassword = hash;
  console.log("كلمة السر الادمن مشفرة 🔒");
});

// Schema GraphQL
const schema = buildSchema(`
  type User {
    id: ID
    username: String
  }

  type Post {
    id: ID
    userId: ID
    content: String
  }

  type Query {
    users: [User]
    posts: [Post]
  }

  type Mutation {
    register(username: String!, password: String!): String
    login(username: String!, password: String!): String
    createPost(userId: ID!, content: String!): String
  }
`);

// Resolver
const root = {
  users: () => users.map(u => ({ id: u.id, username: u.username })),
  posts: () => posts,

  register: async ({ username, password }) => {
    const existing = users.find(u => u.username === username);
    if(existing) return "اليوزر موجود بالفعل ❌";
    const hashed = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();
    users.push({ id, username, password: hashed });
    return `تم التسجيل بنجاح ✔`;
  },

  login: async ({ username, password }) => {
    const user = users.find(u => u.username === username);
    if(!user) return "اليوزر غير موجود ❌";
    const valid = await bcrypt.compare(password, user.password);
    if(!valid) return "كلمة السر خاطئة ❌";
    return `تم تسجيل الدخول بنجاح ✔`;
  },

  createPost: ({ userId, content }) => {
    const user = users.find(u => u.id === userId);
    if(!user) return "اليوزر غير موجود ❌";
    const id = crypto.randomUUID();
    posts.push({ id, userId, content });
    return "تم إنشاء البوست بنجاح ✔";
  }
};

// Middleware للتحقق من كلمة سر الادمن (اختياري)
app.use('/graphql', async (req, res, next) => {
  const adminPassword = req.headers['x-admin-password'];
  const authenticated = adminPassword ? await bcrypt.compare(adminPassword, hashedAdminPassword) : false;
  req.authenticated = authenticated;
  next();
});

// GraphQL endpoint
app.use('/graphql', graphqlHTTP((req) => ({
  schema,
  rootValue: root,
  graphiql: true,
  context: { authenticated: req.authenticated }
})));

app.listen(3000, () => console.log("السيرفر خدام على البورت 3000 🔥"));