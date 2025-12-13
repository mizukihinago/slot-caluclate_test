const GAS_URL = "https://script.google.com/macros/s/AKfycbySABBKkGXohVO2fLwJslFM5hxZgD6Vqpb1tiEySvo9s1ti2zwYTvMZsFC1tdSTtgMuNQ/exec";

// ===========================================
// 行の追加・削除
// ===========================================

function addRow() {
    const table = document.getElementById('dynamicTable');
    const newRow = document.createElement('tr');

    // 1行目の各セルを再現 (初期値設定を維持)
    newRow.innerHTML = `
        <td><input type="text" value="hoge" /></td>
        <td><input type="number" value="0" /></td>
        <td><input type="number" value="10000" /></td>
        <td><input type="number" value="1000" /></td>
        <td><input type="number" step="0.01" value="5.0"/></td>
        <td><input type="number" value="0" /></td>
        <td><input type="number" value="0" /></td>
        <td><button type="button" onclick="removeRow(this)">行削除</button></td>
    `;

    table.tBodies[0].appendChild(newRow);
    
    // UI改善：新しく追加された行の最初の入力欄にフォーカスを当てる
    const firstInput = newRow.querySelector('input');
    if (firstInput) {
        firstInput.focus();
    }
}

function removeRow(button) {
    // 最終行の削除を防ぐためのチェック
    const tableBody = button.closest('tbody');
    if (tableBody.rows.length > 1) {
        button.closest('tr').remove();
    } else {
        alert("最低1行は必要です。");
    }
}

// UI改善：金額の正負によってCSSクラスを付与するヘルパー関数
function applyClass(element, value) {
    element.classList.remove('positive', 'negative', 'zero');
    if (value > 0) {
        element.classList.add('positive');
    } else if (value < 0) {
        element.classList.add('negative');
    } else {
        element.classList.add('zero');
    }
}

// ===========================================
// メイン計算処理 (確認ダイアログ追加 + スクロール制御)
// ===========================================

function calculateResults() {
    
    // ★★★ スクロール制御: 現在のスクロール位置を記憶する ★★★
    const scrollY = window.scrollY || document.documentElement.scrollTop; 
    
    const rows = document.querySelectorAll('#dynamicTable tbody tr');
    const resultBody = document.querySelector('#resultTable tbody');
    resultBody.innerHTML = ''; // 初期化

    const totalNetIncomeEl = document.getElementById('totalNetIncome');
    const avgNetIncomeEl = document.getElementById('avgNetIncome');
    
    const calculateButton = document.querySelector('button[onclick="calculateResults()"]'); 
    
    let totalNetIncome = 0;
    let netIncomes = []; 

    // === 1. 計算と結果データの準備 ===
    rows.forEach((row) => {
        const cells = row.querySelectorAll('td input');
        const name = cells[0].value || '';

        const replay = parseFloat(cells[1].value) || 0;
        const investment = parseFloat(cells[2].value) || 0;
        const payout = parseFloat(cells[3].value) || 0;
        const rate = parseFloat(cells[4].value) || 0;
        const cashOut = parseFloat(cells[5].value) || 0;
        const laborCost = parseFloat(cells[6].value) || 0;

        let netIncome = 0;
        
        // ユーザー様の元の計算ロジック
        if (rate > 0) {
            netIncome =
                payout / (rate / 100) +
                cashOut -
                (investment + replay / (rate / 100) + laborCost);
        }
        
        totalNetIncome += netIncome;
        
        netIncomes.push({ 
            name, 
            netIncome,
            replay, 
            investment, 
            payout, 
            rate, 
            cashOut, 
            laborCost
        });
    });

    const avgNetIncome =
        netIncomes.length > 0 ? totalNetIncome / netIncomes.length : 0;

    // === 2. サマリーと結果表の表示 ===
    totalNetIncomeEl.textContent = totalNetIncome.toFixed(2);
    avgNetIncomeEl.textContent = avgNetIncome.toFixed(2);
    applyClass(totalNetIncomeEl, totalNetIncome);
    applyClass(avgNetIncomeEl, avgNetIncome);

    const detailRecordsToSend = [];
    netIncomes.forEach((data) => {
        const adjustAmount = avgNetIncome - data.netIncome;
        const resultRow = document.createElement('tr');
        
        resultRow.innerHTML = `
            <td>${data.name}</td>
            <td class="result-netincome">${data.netIncome.toFixed(2)}</td>
            <td class="result-adjust">${adjustAmount.toFixed(2)}</td>
        `;
        resultBody.appendChild(resultRow);
        
        const netIncomeCell = resultRow.querySelector('.result-netincome');
        const adjustCell = resultRow.querySelector('.result-adjust');
        applyClass(netIncomeCell, parseFloat(data.netIncome.toFixed(2)));
        applyClass(adjustCell, parseFloat(adjustAmount.toFixed(2)));

        detailRecordsToSend.push({
            name: data.name,
            replay: data.replay,
            investment: data.investment,
            payout: data.payout,
            rate: data.rate,
            cashOut: data.cashOut,
            laborCost: data.laborCost,
            netIncome: data.netIncome.toFixed(2),
            adjustAmount: adjustAmount.toFixed(2)
        });
    });
    
    // スクロール制御: 結果表示直後にスクロール位置を復元
    setTimeout(() => {
        window.scrollTo(0, scrollY);
    }, 0); 
    
    // === 3. データ保存の確認と分岐処理 (追加箇所) ===
    if (detailRecordsToSend.length > 0) {
        
        // ★★★ 修正箇所: confirmダイアログを表示 ★★★
        const isConfirmed = confirm("計算結果をスプレッドシートに保存しますか？\n（キャンセルした場合、計算結果の表示のみ行われます）");

        if (isConfirmed) {
            // OKが押された場合（データ保存を実行）
            const summaryDataToSend = {
                totalNetIncome: totalNetIncome.toFixed(2),
                avgNetIncome: avgNetIncome.toFixed(2)
            };
            const combinedDataToSend = {
                details: detailRecordsToSend,
                summary: summaryDataToSend
            };

            if (calculateButton) {
                calculateButton.disabled = true; 
                calculateButton.textContent = '送信中...'; 
            }
            // GAS連携関数にスクロール位置を渡して実行
            sendDataToGas(combinedDataToSend, calculateButton, scrollY); 
            
        } else {
            // キャンセルが押された場合
            alert("計算結果の保存はスキップされました。");
            // 結果表示は完了しており、送信処理は行われない。
        }
    }
}

// ===========================================
// GAS連携処理 (非同期完了後のスクロール制御ロジック追加)
// ===========================================

// initialScrollY 引数を受け取るように変更
function sendDataToGas(combinedData, buttonElement, initialScrollY) { 
    
    const dataToSend = combinedData;

    fetch(GAS_URL, {
        method: 'POST',
        mode: 'cors', 
        headers: {
            'Content-Type': 'text/plain;charset=utf-8', 
        },
        body: JSON.stringify(dataToSend)
    })
    .then(response => response.json())
    .then(result => {
        if (result.status === 'success') {
            console.log("GASへのデータ送信に成功しました:", result);
            alert(`計算結果 ${result.count}件をスプレッドシートに保存しました！`);
        } else {
            console.error("GASでの処理に失敗しました:", result.message);
            alert("データの保存に失敗しました: " + result.message);
        }
    })
    .catch(error => {
        console.error("通信エラー:", error);
        alert("データの送信中にエラーが発生しました。");
    })
    .finally(() => { 
        if (buttonElement) {
            buttonElement.disabled = false;
            buttonElement.textContent = '結果計算とデータ保存'; // ボタンテキストを元に戻す
            
            // スクロール制御: 送信完了後のボタン状態リセット後にスクロールを再修正
            setTimeout(() => {
                window.scrollTo(0, initialScrollY);
            }, 0);
        }
    });
}

function exportToPdf() {
    alert("PDF出力機能は現在 window.print() を使用しています。");
    window.print();
}
