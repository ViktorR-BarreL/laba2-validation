const express = require('express');
const Joi = require('joi');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Схема валидации для регистрации
const registrationSchema = Joi.object({
    username: Joi.string()
        .pattern(/^[a-zA-Zа-яА-Я0-9]+$/) // Разрешаем кириллицу, латиницу и цифры
        .min(3)
        .max(30)
        .required()
        .messages({
            'string.pattern.base': 'Имя пользователя должно содержать только буквы и цифры',
            'string.min': 'Имя пользователя должно быть не менее 3 символов',
            'string.max': 'Имя пользователя должно быть не более 30 символов',
            'any.required': 'Имя пользователя обязательно'
        }),
    
    email: Joi.string()
        .email()
        .required()
        .messages({
            'string.email': 'Введите корректный email адрес',
            'any.required': 'Email обязателен'
        }),
    
    password: Joi.string()
        .min(6)
        .required()
        .messages({
            'string.min': 'Пароль должен быть не менее 6 символов',
            'any.required': 'Пароль обязателен'
        }),
    
    age: Joi.number()
        .integer()
        .min(18)
        .max(100)
        .required()
        .messages({
            'number.min': 'Возраст должен быть не менее 18 лет',
            'number.max': 'Возраст должен быть не более 100 лет',
            'any.required': 'Возраст обязателен'
        })
});

// Хранилище данных (временное)
let users = [];

// Маршрут для главной страницы
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Маршрут для регистрации
app.post('/register', (req, res) => {
    console.log('Получен запрос на регистрацию:', req.body);
    
    // Валидация на стороне сервера
    const { error, value } = registrationSchema.validate(req.body, { abortEarly: false });

    if (error) {
        console.log('Ошибки валидации:', error.details);
        
        const errorMessages = error.details.map(detail => {
            // Преобразуем технические сообщения в понятные пользователю
            switch(detail.context.key) {
                case 'username':
                    if (detail.type === 'string.pattern.base') return 'Имя пользователя должно содержать только буквы и цифры';
                    if (detail.type === 'string.min') return 'Имя пользователя должно быть не менее 3 символов';
                    if (detail.type === 'string.max') return 'Имя пользователя должно быть не более 30 символов';
                    return 'Имя пользователя обязательно';
                
                case 'email':
                    return 'Введите корректный email адрес';
                
                case 'password':
                    if (detail.type === 'string.min') return 'Пароль должен быть не менее 6 символов';
                    return 'Пароль обязателен';
                
                case 'age':
                    if (detail.type === 'number.min') return 'Возраст должен быть не менее 18 лет';
                    if (detail.type === 'number.max') return 'Возраст должен быть не более 100 лет';
                    return 'Возраст обязателен';
                
                default:
                    return detail.message;
            }
        });

        return res.status(400).json({
            success: false,
            message: 'Пожалуйста, исправьте ошибки в форме',
            errors: errorMessages
        });
    }

    // Проверка уникальности email
    const existingUser = users.find(user => user.email === value.email);
    if (existingUser) {
        return res.status(400).json({
            success: false,
            message: 'Пользователь с таким email уже существует'
        });
    }

    // Проверка уникальности имени пользователя
    const existingUsername = users.find(user => user.username === value.username);
    if (existingUsername) {
        return res.status(400).json({
            success: false,
            message: 'Пользователь с таким именем уже существует'
        });
    }

    // Сохранение пользователя
    const newUser = {
        id: users.length + 1,
        ...value,
        createdAt: new Date()
    };
    users.push(newUser);

    console.log('Пользователь успешно зарегистрирован:', newUser);

    res.json({
        success: true,
        message: 'Регистрация завершена успешно!',
        user: {
            id: newUser.id,
            username: newUser.username,
            email: newUser.email,
            age: newUser.age
        },
        timestamp: new Date().toLocaleString()
    });
});

// Маршрут для получения всех пользователей
app.get('/users', (req, res) => {
    res.json(users);
});

// Маршрут для проверки работы сервера
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Сервер работает',
        usersCount: users.length 
    });
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
    console.log(`Текущая директория: ${__dirname}`);
});