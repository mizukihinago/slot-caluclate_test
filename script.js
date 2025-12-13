function addRow() {
  const table = document.getElementById('dynamicTable');
  const newRow = document.createElement('tr');

  // 1行目の各セルを再現
  newRow.innerHTML = `
    <td><input type="text" /></td>
    <td><input type="number" value="0" /></td>
    <td><input type="number" value="0" /></td>
    <td><input type="number" value="0" /></td>
    <td><input type="number" step="0.01" value="5.0"/></td>
    <td><input type="number" value="0" /></td>
    <td><input type="number" value="0" /></td>
    <td><button type="button" onclick="removeRow(this)">行削除</button></td>
  `;

  table.tBodies[0].appendChild(newRow);
}

function removeRow(button) {
  button.closest('tr').remove();
}

function calculateResults() {
  const rows = document.querySelectorAll('#dynamicTable tbody tr');
  const resultBody = document.querySelector('#resultTable tbody');
  resultBody.innerHTML = ''; // 初期化

  const totalNetIncomeEl = document.getElementById('totalNetIncome');
  const avgNetIncomeEl = document.getElementById('avgNetIncome');

  let totalNetIncome = 0;
  let netIncomes = [];

  // 1回目のループ → 実質収支を計算して配列に格納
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
    netIncomes.push({ name, netIncome });
  });

  // 合計収支と一人当たりの収支を計算
  const avgNetIncome =
    netIncomes.length > 0 ? totalNetIncome / netIncomes.length : 0;

  // 新しいテーブルに結果を表示
  totalNetIncomeEl.textContent = totalNetIncome.toFixed(2);
  avgNetIncomeEl.textContent = avgNetIncome.toFixed(2);

  // 2回目のループ → 調整金額を計算して結果表に表示
  netIncomes.forEach((data) => {
    const adjustAmount = avgNetIncome - data.netIncome;
    const resultRow = document.createElement('tr');
    resultRow.innerHTML = `
      <td>${data.name}</td>
      <td>${data.netIncome.toFixed(2)}</td>
      <td>${adjustAmount.toFixed(2)}</td>
    `;
    resultBody.appendChild(resultRow);
  });
}

function exportToPdf() {
  window.print();
}
