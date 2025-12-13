const GAS_URL = "https://script.google.com/macros/s/AKfycbySABBKkGXohVO2fLwJslFM5hxZgD6Vqpb1tiEySvo9s1ti2zwYTvMZsFC1tdSTtgMuNQ/exec";

function addRow() {
  const table = document.getElementById('dynamicTable');
  const newRow = document.createElement('tr');

  // 1行目の各セルを再現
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
  
  // ★UI改善：新しく追加された行の最初の入力欄にフォーカスを当てる
  const firstInput = newRow.querySelector('input');
  if (firstInput) {
      firstInput.focus();
  }
}

function removeRow(button) {
  button.closest('tr').remove();
}

// ★UI改善：金額の正負によってCSSクラスを付与するヘルパー関数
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

function calculateResults() {
  const rows = document.querySelectorAll('#dynamicTable tbody tr');
  const resultBody = document.querySelector('#resultTable tbody');
  resultBody.innerHTML = ''; // 初期化

  const totalNetIncomeEl = document.getElementById('totalNetIncome');
  const avgNetIncomeEl = document.getElementById('avgNetIncome');
  
  const calculateButton = document.querySelector('button[onclick="calculateResults()"]'); 

  let totalNetIncome = 0;
  let netIncomes = []; 

  // 1回目のループ → 実質収支と入力データを収集
  rows.forEach((row) => {
    const cells = row.querySelectorAll('td input');
    const name = cells[0].value || '';

    const replay = parseFloat(cells[1].value) || 0; // 再プレイ枚数
    const investment = parseFloat(cells[2].value) || 0; // 現金投資額
    const payout = parseFloat(cells[3].value) || 0; // 回収枚数
    const rate = parseFloat(cells[4].value) || 0; // レート
    const cashOut = parseFloat(cells[5].value) || 0; // 現金回収
    const laborCost = parseFloat(cells[6].value) || 0; // 人件費

    let netIncome = 0;
    if (rate > 0) {
      // 収支計算ロジック
      netIncome =
        payout / (rate / 100) +
        cashOut -
        (investment + replay / (rate / 100) + laborCost);
    }
    totalNetIncome += netIncome;
    
    // すべての入力データと計算結果を配列に保持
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

  // 合計収支と一人当たりの収支を計算
  const avgNetIncome =
    netIncomes.length > 0 ? totalNetIncome / netIncomes.length : 0;

  // 新しいテーブルに結果を表示
  totalNetIncomeEl.textContent = totalNetIncome.toFixed(2);
  avgNetIncomeEl.textContent = avgNetIncome.toFixed(2);
  
  // ★UI改善：サマリ結果に正負クラスを付与
  applyClass(totalNetIncomeEl, totalNetIncome);
  applyClass(avgNetIncomeEl, avgNetIncome);


  // 2回目のループ → 調整金額を計算し、送信用のデータ構造を準備
  const detailRecordsToSend = []; // 詳細データ（Sheet 1向け）
  netIncomes.forEach((data) => {
    const adjustAmount = avgNetIncome - data.netIncome;
    const resultRow = document.createElement('tr');
    resultRow.innerHTML = `
      <td>${data.name}</td>
      <td class="result-netincome">${data.netIncome.toFixed(2)}</td>
      <td class="result-adjust">${adjustAmount.toFixed(2)}</td>
    `;
    resultBody.appendChild(resultRow);

    // ★UI改善：結果表の金額に正負クラスを付与
    const netIncomeCell = resultRow.querySelector('.result-netincome');
    const adjustCell = resultRow.querySelector('.result-adjust');
    
    applyClass(netIncomeCell, parseFloat(data.netIncome.toFixed(2)));
    applyClass(adjustCell, parseFloat(adjustAmount.toFixed(2)));


    // 詳細データ（10項目）を送信用の配列に追加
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
  
  // サマリーデータ（Sheet 2向け）を準備
  const summaryDataToSend = {
      totalNetIncome: totalNetIncome.toFixed(2),
      avgNetIncome: avgNetIncome.toFixed(2)
  };
  
  // 総合データを送信用のオブジェクトにまとめる
  const combinedDataToSend = {
      details: detailRecordsToSend,
      summary: summaryDataToSend
  };

  if (detailRecordsToSend.length > 0) {
      if (calculateButton) {
          calculateButton.disabled = true; 
          calculateButton.textContent = '送信中...'; 
      }
      // 修正：結合したオブジェクトを送信（二重送信防止機能込み）
      sendDataToGas(combinedDataToSend, calculateButton); 
  }
}

// ボタン要素を引数として受け取るように変更
function sendDataToGas(combinedData, buttonElement) { 
    // データをJSON形式に変換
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
            buttonElement.textContent = '結果計算とデータ保存'; // ★UI改善：ボタンテキストを元に戻す
        }
    });
}

function exportToPdf() {
  window.print();
}
