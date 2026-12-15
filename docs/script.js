
// 問題データを保持する変数
let allQuestions = [];

// 選択されたカテゴリと問題数
let selectedCategories = [];
let selectedQuestionCount = null;

// 今回のクイズで使用する問題
let quizQuestions = [];

// 現在の問題番号
let currentQuestionIndex = 0;

// 正解数・誤答数・スキップ数
let correctCount = 0;
let wrongCount = 0;
let skipCount = 0;

// HTMLの読み込みが終わってから処理を開始
document.addEventListener("DOMContentLoaded", async () => {

    const status = document.getElementById("load-status");

    try {
        // JSONファイルを読み込む
        const response = await fetch("data/QuizData.json");

        if (!response.ok) {
            throw new Error("JSONファイルを読み込めませんでした。");
        }

        allQuestions = await response.json();

        // カテゴリ選択肢を作成
        createCategoryList();

        status.textContent =
            `問題データを ${allQuestions.length} 問読み込みました。`;

    } catch (error) {
        status.textContent = "問題データの読み込みに失敗しました。";
        console.error(error);
    }
});


// カテゴリ選択肢を作成する
function createCategoryList() {

    const categoryList = document.getElementById("category-list");

    // JSONに含まれるカテゴリを重複なしで取得
    const categories = [...new Set(
        allQuestions.map(question => question.Category)
    )];

    categories.forEach(category => {
        const label = document.createElement("label");
        const checkbox = document.createElement("input");

        // カテゴリごとの問題数を集計
        const count = allQuestions.filter(
            question => question.Category === category
        ).length;
        
        checkbox.type = "checkbox";
        checkbox.value = category;
        checkbox.addEventListener("change", updateQuestionCount);

        label.appendChild(checkbox);
        label.append(` ${category} (${count})`);
        categoryList.appendChild(label);
    });
}


// 選択されたカテゴリに応じて問題数を更新する
function updateQuestionCount() {

    const categoryList = document.getElementById("category-list");
    const countList = document.getElementById("question-count-list");
    const startButton = document.getElementById("start-button");

    // 選択されているカテゴリを取得
    selectedCategories = Array.from(
        categoryList.querySelectorAll("input:checked")
    ).map(checkbox => checkbox.value);

    // 問題数の選択肢をいったんクリア
    countList.replaceChildren();

    // 問題数の選択をリセット
    selectedQuestionCount = null;
    startButton.disabled = true;

    // カテゴリが選択されていなければ終了
    if (selectedCategories.length === 0) {
        return;
    }

    // 選択カテゴリに該当する問題数を数える
    const questionCount = allQuestions.filter(question =>
        selectedCategories.includes(question.Category)
    ).length;

    // 問題数の選択肢を作成
    const options = [];

    if (questionCount >= 10) {
        options.push({ value: "10", label: "10問" });
    }

    if (questionCount >= 20) {
        options.push({ value: "20", label: "20問" });
    }

    if (questionCount > 0) {
        options.push({ value: "all", label: "すべて" });
    }

    options.forEach(option => {

        const label = document.createElement("label");
        const radio = document.createElement("input");

        radio.type = "radio";
        radio.name = "question-count";
        radio.value = option.value;

        radio.addEventListener("change", () => {
            selectedQuestionCount = option.value;
            startButton.disabled = false;
        });

        label.appendChild(radio);
        label.append(` ${option.label}`);

        countList.appendChild(label);
    });
}

// 問題をランダムに並べ替える
function shuffleQuestions(questions) {

    // 元の配列を変更しないようにコピー
    const shuffled = [...questions];

    // Fisher-Yatesシャッフル
    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] =
            [shuffled[j], shuffled[i]];
    }

    return shuffled;
}

// スタートボタン
document.getElementById("start-button").addEventListener("click", startQuiz);

// クイズを開始する
function startQuiz() {

    // 選択されたカテゴリの問題を抽出
    const filteredQuestions = allQuestions.filter(question =>
        selectedCategories.includes(question.Category)
    );

    // 問題をシャッフル
    const shuffledQuestions = shuffleQuestions(filteredQuestions);

    // 出題数を決定
    let questionCount;

    if (selectedQuestionCount === "all") {
        questionCount = shuffledQuestions.length;
    } else {
        questionCount = Number(selectedQuestionCount);
    }

    // 今回出題する問題を決定
    quizQuestions = shuffledQuestions.slice(0, questionCount);

    // 各種情報を初期化
    currentQuestionIndex = 0;
    correctCount = 0;
    wrongCount = 0;
    skipCount = 0;

    // 初期画面を隠す
    document.getElementById("start-screen").hidden = true;

    // 問題画面を表示
    document.getElementById("question-screen").hidden = false;

    // 第1問を表示
    displayQuestion();
}


// 問題を画面に表示する
function displayQuestion() {

    const question = quizQuestions[currentQuestionIndex];

    // 問題番号
    document.getElementById("question-progress").textContent =
        `(${currentQuestionIndex + 1} / ${quizQuestions.length})`;

    // 問題文
    document.getElementById("question-text").textContent =
        question.Question;

    // 選択肢をいったんクリア
    const choiceList = document.getElementById("choice-list");
    choiceList.replaceChildren();

    // Q_Typeに応じて入力形式を決定
    const inputType = question.Q_Type === "S" ? "radio" : "checkbox";

    // 選択肢を表示
    question.Choices.forEach((choice, index) => {

        const label = document.createElement("label");
        const input = document.createElement("input");

        input.type = inputType;
        input.name = "answer";
        input.value = index + 1;

        label.appendChild(input);
        label.append(` ${choice}`);

        choiceList.appendChild(label);
    });
}

// 回答を採点する
function checkAnswer() {
    const question = quizQuestions[currentQuestionIndex];

    // 選択された回答を取得
    const selectedAnswers = Array.from(
        document.querySelectorAll("#choice-list input:checked")
    ).map(input => Number(input.value));

    // 未選択ならメッセージを表示
    if (selectedAnswers.length === 0) {
        alert("選択肢を選んでください。");
        return;
    }

    // 正解番号を取得
    const correctAnswers = question.Answer;

    // 正解判定（複数回答も含めて完全一致）
    const isCorrect =
        selectedAnswers.length === correctAnswers.length &&
        selectedAnswers.every(answer => correctAnswers.includes(answer));

    // 正解数・誤答数を更新
    if (isCorrect) {
        correctCount++;
    } else {
        wrongCount++;
    }

    // 採点結果を表示
    const answerResult = document.getElementById("answer-result");
    
    answerResult.textContent = isCorrect ? "正解" : "不正解";
    answerResult.className = isCorrect ? "correct" : "incorrect";

    // 問題文を表示
    document.getElementById("result-question-text").textContent =
        question.Question;

    // 選択肢を表示
    const resultChoiceList = document.getElementById("result-choice-list");
    resultChoiceList.replaceChildren();

    question.Choices.forEach((choice, index) => {
        const number = index + 1;
        const label = document.createElement("p");

        label.textContent = `${number}. ${choice}`;

        if (selectedAnswers.includes(number)) {
            const mark = document.createElement("span");
            mark.textContent = " 【あなたの回答】";
            mark.classList.add("your-answer");

            label.appendChild(mark);
        }

        //if (correctAnswers.includes(number)) {
        //    message += " 【正解】";
        //}

        resultChoiceList.appendChild(label);
    });

    // 正解番号を表示
    document.getElementById("correct-answer-text").textContent =
        correctAnswers.join("、");

    // 解説を表示
    document.getElementById("explanation-text").textContent =
        question.Note;

    // 出典を表示
    document.getElementById("source-text").textContent =
        question.Source || "";

    // 回答を変更できないようにする
    document.querySelectorAll("#choice-list input").forEach(input => {
        input.disabled = true;
    });

    // 問題画面を隠す
    document.getElementById("question-screen").hidden = true;

    // 採点画面を表示
    document.getElementById("result-screen").hidden = false;
}

// 次の問題へ進む
function nextQuestion() {

    currentQuestionIndex++;

    // 最後の問題まで終わった場合
    if (currentQuestionIndex >= quizQuestions.length) {
        showSummary();
        return;
    }

    // 問題画面を表示
    document.getElementById("result-screen").hidden = true;
    document.getElementById("question-screen").hidden = false;

    // 次の問題を表示
    displayQuestion();
}

// 問題をスキップする
function skipQuestion() {

    skipCount++;

    nextQuestion();
}

// クイズを終了する
function endQuiz() {

    const confirmed = confirm(
        "本当にクイズを終了しますか？"
    );

    if (!confirmed) {
        return;
    }

    showSummary();
}

// まとめ画面を表示する
function showSummary() {

    document.getElementById("question-screen").hidden = true;
    document.getElementById("result-screen").hidden = true;

    document.getElementById("correct-count").textContent = correctCount;
    document.getElementById("wrong-count").textContent = wrongCount;
    document.getElementById("skip-count").textContent = skipCount;

    document.getElementById("summary-message").textContent =
    "お疲れさまでした！";

    document.getElementById("summary-screen").hidden = false;
}

// 最初の画面に戻る
function returnToStart() {

    // 選択カテゴリをすべて解除
    document.querySelectorAll(
        "#category-list input"
    ).forEach(checkbox => {
        checkbox.checked = false;
    });

    // 問題数の選択肢を消去
    document.getElementById(
        "question-count-list"
    ).replaceChildren();

    // クイズの状態をリセット
    selectedCategories = [];
    selectedQuestionCount = null;
    quizQuestions = [];
    currentQuestionIndex = 0;

    // 正解数・誤答数・スキップ数をリセット
    correctCount = 0;
    wrongCount = 0;
    skipCount = 0;

    // 問題画面の選択肢も消去
    document.getElementById(
        "choice-list"
    ).replaceChildren();

    // スタートボタンを無効化
    document.getElementById(
        "start-button"
    ).disabled = true;

    // 画面を初期状態に戻す
    document.getElementById("start-screen").hidden = false;
    document.getElementById("question-screen").hidden = true;
    document.getElementById("result-screen").hidden = true;
    document.getElementById("summary-screen").hidden = true;
}

// ボタンと処理を接続
document.getElementById("answer-button")
    .addEventListener("click", checkAnswer);

document.getElementById("next-button")
    .addEventListener("click", nextQuestion);

document.getElementById("skip-button")
    .addEventListener("click", skipQuestion);

document.getElementById("end-button-question")
    .addEventListener("click", endQuiz);

document.getElementById("end-button-result")
    .addEventListener("click", endQuiz);

document.getElementById("return-button")
    .addEventListener("click", returnToStart);
