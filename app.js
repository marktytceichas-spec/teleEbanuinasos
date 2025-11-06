// --- КОНФИГУРАЦИЯ ---
const API_BASE_URL = 'https://marktytceichas-spec.github.io/teleEbanuinasos/'; // !!! ЗАМЕНИТЕ НА ВАШ АДРЕС БЭКЕНДА !!!

// Получение ID пользователя Telegram
const userId = Telegram.WebApp.initDataUnsafe.user 
    ? Telegram.WebApp.initDataUnsafe.user.id 
    : 11111; // Заглушка, если запускается вне Telegram

// --- ЭЛЕМЕНТЫ ИНТЕРФЕЙСА ---
const balanceDisplay = document.getElementById('balance-display');
const betInput = document.getElementById('bet-input');
const spinButton = document.getElementById('spin-button');
const messageDisplay = document.getElementById('message');
const slotMachine = document.getElementById('slot-machine');
const reels = [
    document.getElementById('reel-1'),
    document.getElementById('reel-2'),
    document.getElementById('reel-3')
];
const bonusInfo = document.getElementById('bonus-info');
const bonusSpinsDisplay = document.getElementById('bonus-spins');

// --- ФУНКЦИИ ВЗАИМОДЕЙСТВИЯ С API ---

/**
 * Запрашивает текущий баланс пользователя.
 */
async function fetchBalance() {
    try {
        const response = await fetch(`${API_BASE_URL}/get_balance/${userId}`);
        if (!response.ok) throw new Error('Ошибка получения баланса');
        
        const data = await response.json();
        balanceDisplay.textContent = data.balance.toFixed(2);
    } catch (error) {
        console.error("Ошибка при получении баланса:", error);
        messageDisplay.textContent = "Ошибка связи с сервером.";
    }
}

/**
 * Отправляет запрос на вращение барабанов.
 */
async function handleSpin() {
    const bet = parseInt(betInput.value);
    
    // Блокируем кнопку на время вращения
    spinButton.disabled = true;
    messageDisplay.textContent = "Крутим...";
    
    try {
        // [1] Визуальная анимация прокрутки (имитация)
        animateSpin();

        // [2] Запрос к бэкенду
        const response = await fetch(`${API_BASE_URL}/spin`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ user_id: userId, bet: bet })
        });
        
        const data = await response.json();

        if (!response.ok) {
             // Обработка ошибок бэкенда (например, недостаток денег)
            messageDisplay.textContent = data.detail || "Ошибка игры.";
            fetchBalance(); // Обновим баланс на всякий случай
            return;
        }

        // [3] Отображение результатов
        setTimeout(() => {
            stopSpin(data.results);
            updateUI(data);
        }, 1500); // Задержка для анимации

    } catch (error) {
        console.error("Ошибка при вращении:", error);
        messageDisplay.textContent = "Ошибка сети.";
        spinButton.disabled = false;
        fetchBalance(); 
    }
}

// --- ФУНКЦИИ ВИЗУАЛИЗАЦИИ И ОБНОВЛЕНИЯ ИНТЕРФЕЙСА ---

/**
 * Запускает анимацию прокрутки
 */
function animateSpin() {
    reels.forEach(reel => {
        // Устанавливаем случайные символы для эффекта прокрутки
        reel.textContent = '?';
        reel.style.transform = 'translateY(-100%)'; 
    });
    slotMachine.classList.remove('bonus-mode');
}

/**
 * Останавливает анимацию и показывает результат
 */
function stopSpin(results) {
    results.forEach((symbol, index) => {
        // Отображаем фактический результат
        reels[index].textContent = symbol;
        reels[index].style.transform = 'translateY(0)'; // Возвращаем на место
    });
}

/**
 * Обновляет все элементы интерфейса после получения ответа от API
 */
function updateUI(data) {
    balanceDisplay.textContent = data.new_balance.toFixed(2);
    spinButton.disabled = false;

    // Сообщение о выигрыше/проигрыше
    if (data.win_amount > 0) {
        messageDisplay.textContent = `${data.win_message}. Выигрыш: ${data.win_amount.toFixed(2)}`;
    } else {
        messageDisplay.textContent = data.win_message; // "Проигрыш"
    }

    // Обработка бонусного режима
    if (data.is_bonus_active) {
        slotMachine.classList.add('bonus-mode');
        bonusInfo.style.display = 'block';
        bonusSpinsDisplay.textContent = data.bonus_spins_remaining;
        
        if (data.bonus_spins_remaining > 0) {
            messageDisplay.textContent += " БОНУС: Бесплатный спин (x2)!";
        }
    } else {
        slotMachine.classList.remove('bonus-mode');
        bonusInfo.style.display = 'none';
    }
}

// --- ИНИЦИАЛИЗАЦИЯ ---

window.onload = () => {
    // Устанавливаем обработчик кнопки
    spinButton.addEventListener('click', handleSpin);
    
    // Загружаем начальный баланс
    fetchBalance();
    
    // Проверяем, доступны ли API Telegram
    if (Telegram.WebApp.ready) {
        Telegram.WebApp.expand(); // Разворачиваем Web App на весь экран
    }
};