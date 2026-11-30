// ================================
// তাকওয়া সোসাইটি - Main JavaScript
// ================================

// ডেটা সংরক্ষণ
let members = JSON.parse(localStorage.getItem("members")) || [];

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];

const months = [
    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ",
    "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর",
    "অক্টোবর", "নভেম্বর", "ডিসেম্বর"
];

// বাংলা টাকার ফরম্যাট
function money(amount) {
    return "৳ " + Number(amount).toLocaleString("bn-BD");
}

// HTML নিরাপদে দেখানো
function safe(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ডেটা সংরক্ষণ
function saveData() {
    localStorage.setItem("members", JSON.stringify(members));
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

// তারিখ
document.getElementById("today").textContent =
    new Date().toLocaleDateString("bn-BD", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });

// ================================
// সদস্য যোগ করা
// ================================

function showMemberForm() {
    document.getElementById("memberForm").classList.toggle("hidden");
}

function addMember() {
    const name = document.getElementById("memberName").value.trim();
    const phone = document.getElementById("memberPhone").value.trim();
    const id = document.getElementById("memberId").value.trim();

    if (!name || !phone || !id) {
        alert("সদস্যের সকল তথ্য পূরণ করুন");
        return;
    }

    if (members.some(member => member.id === id)) {
        alert("এই সদস্য নম্বর আগে থেকেই আছে");
        return;
    }

    members.push({
        id,
        name,
        phone
    });

    saveData();

    document.getElementById("memberName").value = "";
    document.getElementById("memberPhone").value = "";
    document.getElementById("memberId").value = "";

    document.getElementById("memberForm").classList.add("hidden");

    renderAll();

    alert("নতুন সদস্য সফলভাবে যোগ হয়েছে");
}

// ================================
// সদস্যের তালিকা
// ================================

function renderMembers() {
    const table = document.getElementById("memberTable");
    const select = document.getElementById("transactionMember");

    table.innerHTML = "";
    select.innerHTML = '<option value="">সদস্য নির্বাচন করুন</option>';

    members.forEach(member => {

        let deposit = 0;
        let loan = 0;
        let repayment = 0;

        transactions
            .filter(t => t.memberId === member.id)
            .forEach(t => {
                if (t.type === "deposit") deposit += t.amount;
                if (t.type === "loan") loan += t.amount;
                if (t.type === "repayment") repayment += t.amount;
            });

        table.innerHTML += 
            <tr>
                <td>${safe(member.id)}</td>
                <td>${safe(member.name)}</td>
                <td>${safe(member.phone)}</td>
                <td>${money(deposit)}</td>
                <td>${money(Math.max(0, loan - repayment))}</td>
            </tr>
        ;

        select.innerHTML += 
            <option value="${safe(member.id)}">
                ${safe(member.name)} - ${safe(member.id)}
            </option>
        ;
    });
}

// ================================
// নতুন লেনদেন
// ================================

function addTransaction() {

    const memberId = document.getElementById("transactionMember").value;
    const type = document.getElementById("transactionType").value;
    const amount = Number(document.getElementById("amount").value);
    const month = document.getElementById("transactionMonth").value;

    if (!memberId || !month || !Number.isFinite(amount) || amount <= 0) {
        alert("সঠিক সদস্য, মাস ও টাকার পরিমাণ নির্বাচন করুন");
        return;
    }

    const member = members.find(m => m.id === memberId);

    if (!member) {
        alert("সদস্য পাওয়া যায়নি");
        return;
    }
    const memberTransactions = transactions.filter(
        t => t.memberId === memberId
    );

    const outstandingLoan = memberTransactions.reduce((total, t) => {
        if (t.type === "loan") return total + t.amount;
        if (t.type === "repayment") return total - t.amount;
        return total;
    }, 0);

    const balance = calculateBalance();

    if (type === "repayment" && amount > outstandingLoan) {
        alert("সদস্যের বকেয়া লোনের চেয়ে বেশি পরিশোধ করা যাবে না");
        return;
    }

    if (type === "withdrawal" && amount > balance) {
        alert("অ্যাকাউন্টে পর্যাপ্ত টাকা নেই");
        return;
    }

    if (type === "repayment" && outstandingLoan <= 0) {
        alert("এই সদস্যের কোনো বকেয়া লোন নেই");
        return;
    }

    if (type === "loan" && amount > balance) {
        alert("অ্যাকাউন্টে পর্যাপ্ত টাকা নেই");
        return;
    }

    transactions.push({
        memberId,
        type,
        amount,
        month,
        year: new Date().getFullYear(),
        date: new Date().toISOString()
    });

    saveData();

    document.getElementById("amount").value = "";
    document.getElementById("transactionMonth").value = "";

    renderAll();

    alert("লেনদেন সফলভাবে সংরক্ষণ হয়েছে");
}

// ================================
// বর্তমান ব্যালেন্স
// ================================

function calculateBalance() {

    let balance = 0;

    transactions.forEach(t => {

        if (t.type === "deposit" || t.type === "repayment") {
            balance += t.amount;
        }

        if (t.type === "loan" || t.type === "withdrawal") {
            balance -= t.amount;
        }

    });

    return balance;
}

// ================================
// মোট হিসাব
// ================================

function renderDashboard() {

    let deposit = 0;
    let loans = 0;
    let repayment = 0;
    let withdrawal = 0;

    transactions.forEach(t => {

        if (t.type === "deposit") deposit += t.amount;
        if (t.type === "loan") loans += t.amount;
        if (t.type === "repayment") repayment += t.amount;
        if (t.type === "withdrawal") withdrawal += t.amount;

    });

    const balance = calculateBalance();

    const outstandingLoan = loans - repayment;

    const totalFund = balance + outstandingLoan;

    document.getElementById("balance").textContent =
        money(balance);

    document.getElementById("totalDeposit").textContent =
        money(deposit);

    document.getElementById("totalLoan").textContent =
        money(loans);

    document.getElementById("totalFund").textContent =
        money(totalFund);
}

// ================================
// মাসভিত্তিক রিপোর্ট
// ================================

function renderMonthlyReport() {

    const selectedYear = Number(
        document.getElementById("yearFilter").value
    );

    const table = document.getElementById("monthlyTable");

    table.innerHTML = "";

    months.forEach(month => {

        let deposit = 0;
        let loan = 0;
        let repayment = 0;
        let withdrawal = 0;

        transactions
            .filter(t => t.month === month && t.year === selectedYear)
            .forEach(t => {

                if (t.type === "deposit") deposit += t.amount;
                if (t.type === "loan") loan += t.amount;
                if (t.type === "repayment") repayment += t.amount;
                if (t.type === "withdrawal") withdrawal += t.amount;

            });

        table.innerHTML += 
            <tr>
                <td>${month}</td>
                <td>${money(deposit)}</td>
                <td>${money(loan)}</td>
                <td>${money(repayment)}</td>
                <td>${money(withdrawal)}</td>
            </tr>
        ;
    });
}
const themeBtn = document.getElementById('theme-btn');

// আগে ডার্ক মোড অন করা থাকলে পেজ লোডে সেটি ধরে রাখবে
if (localStorage.getItem('site-theme') === 'dark') {
  document.body.classList.add('dark-mode');
}

// বাটনে ক্লিক করলে মোড পরিবর্তন ও সেভ করবে
themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');

  if (document.body.classList.contains('dark-mode')) {
    localStorage.setItem('site-theme', 'dark');
  } else {
    localStorage.setItem('site-theme', 'light');
  }
});


renderAll();
