// ===========================
// ELEMENTS
// ===========================
const form = document.getElementById('attendanceForm');
const nameInput = document.getElementById('name');
const placeInput = document.getElementById('placeOfBirth');
const dateInput = document.getElementById('dateOfBirth');
const phoneInput = document.getElementById('phone');
const instagramInput = document.getElementById('instagram');
const communityInput = document.getElementById('community');

const attendanceList = document.getElementById('attendanceList');
const attendanceTable = document.querySelector('#attendanceTable tbody');
const birthTable = document.querySelector('#birthTable tbody');
const monthlyCountTable = document.querySelector('#monthlyCountTable tbody');
const monthlyPercentTable = document.querySelector('#monthlyPercentTable tbody');
const placeGroupTable = document.querySelector('#placeGroupTable tbody');
const monthGroupTable = document.querySelector('#monthGroupTable tbody');
const yearGroupTable = document.querySelector('#yearGroupTable tbody');
const communityGroupTable = document.querySelector('#communityGroupTable tbody');

const toast = document.getElementById('toast');
const downloadBtn = document.getElementById('downloadExcel');

// ===========================
// DATA & STATE
// ===========================
let attendanceData = JSON.parse(localStorage.getItem('attendanceData')) || [];

// ===========================
// HELPERS
// ===========================
const formatDate = date => {
  if (!date) return '-';
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

const capitalize = str => str.charAt(0).toUpperCase() + str.slice(1);

const monthName = monthNumber =>
  new Date(2000, monthNumber - 1).toLocaleString('id-ID', { month: 'long' });

const showToast = msg => {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
};

// ===========================
// RENDER FUNCTIONS
// ===========================
function renderAllData() {
  attendanceList.innerHTML = '';
  attendanceTable.innerHTML = '';
  birthTable.innerHTML = '';

  attendanceData.forEach((entry, index) => {
    const timestamp = `${formatDate(entry.date)} ${new Date(
      entry.date
    ).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
    const isToday =
      new Date(entry.date).toDateString() === new Date().toDateString();

    renderAttendanceCard(entry, index, timestamp, isToday);
    renderAttendanceTableRow(entry, index, timestamp, isToday);
  });

  renderBirthTable();
  updateMonthlyTables();
  renderGroupedTables();
}

// ---------------------------
// Render Attendance Card (Tulisan) dengan tombol hapus
// ---------------------------
function renderAttendanceCard(entry, index, timestamp, isToday) {
  const card = document.createElement('div');
  card.classList.add('attendance-item');
  if (isToday) card.style.background = '#fff3cc';

  card.innerHTML = `
    <div class="attendance-details">
      <strong>Nama:</strong> ${entry.name} <br>
      <strong>Tempat Lahir:</strong> ${entry.place || '-'} <br>
      <strong>Tanggal Lahir:</strong> ${formatDate(entry.dateOfBirth)} <br>
      <strong>No. HP / WA:</strong> ${entry.phone || '-'} <br>
      <strong>Instagram:</strong> ${entry.instagram || '-'} <br>
      <strong>Lingkungan / Komunitas:</strong> ${entry.community || '-'} <br>
      <strong>Waktu Kehadiran:</strong> ${timestamp}
    </div>
    <button class="delete-card-btn">Hapus</button>
  `;

  // Event klik tombol hapus
  card.querySelector('.delete-card-btn').addEventListener('click', () => {
    if (confirm(`Hapus kehadiran ${entry.name}?`)) {
      attendanceData.splice(index, 1);
      localStorage.setItem('attendanceData', JSON.stringify(attendanceData));
      renderAllData();
      showToast("Data berhasil dihapus!");
    }
  });

  attendanceList.appendChild(card);
}

// ---------------------------
// Render Attendance Table Row (Editable)
// ---------------------------
function renderAttendanceTableRow(entry, index, timestamp, isToday) {
  const row = attendanceTable.insertRow();
  row.insertCell(0).innerText = index + 1;

  ['name', 'place', 'dateOfBirth', 'phone', 'instagram', 'community'].forEach(
    (field, i) => {
      const cell = row.insertCell(i + 1);
      cell.contentEditable = true;
      cell.innerText =
        field === 'dateOfBirth' ? formatDate(entry[field]) : entry[field] || '';
      cell.addEventListener('input', () => {
        attendanceData[index][field] = cell.innerText;
        localStorage.setItem('attendanceData', JSON.stringify(attendanceData));
        updateMonthlyTables();
        renderBirthTable();
        renderGroupedTables();
      });
    }
  );

  row.insertCell(7).innerText = timestamp;
  if (isToday) row.style.background = '#fff3cc';
}

// ---------------------------
// Render Birth Table (Grup Tempat & Tanggal Lahir)
// ---------------------------
function renderBirthTable() {
  birthTable.innerHTML = '';
  if (!attendanceData.length) return;

  const grouped = {};
  attendanceData.forEach(entry => {
    const date = new Date(entry.dateOfBirth);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const placeKey = (entry.place || '-').trim().toLowerCase();
    const monthYearKey = `${month}-${year}`;

    if (!grouped[placeKey]) grouped[placeKey] = {};
    if (!grouped[placeKey][monthYearKey]) grouped[placeKey][monthYearKey] = [];
    grouped[placeKey][monthYearKey].push(entry.name);
  });

  let rowNo = 1;
  Object.keys(grouped)
    .sort()
    .forEach(place => {
      const placeRow = birthTable.insertRow();
      const placeCell = placeRow.insertCell();
      placeCell.colSpan = 4;
      placeCell.innerHTML = `<strong>Tempat Lahir: ${capitalize(place)}</strong>`;
      placeCell.style.background = '#ddd';

      Object.keys(grouped[place])
        .sort((a, b) => {
          const [m1, y1] = a.split('-').map(Number);
          const [m2, y2] = b.split('-').map(Number);
          return y1 - y2 || m1 - m2;
        })
        .forEach(monthYear => {
          const subRow = birthTable.insertRow();
          const subCell = subRow.insertCell();
          subCell.colSpan = 4;
          const [month, year] = monthYear.split('-');
          subCell.innerHTML = `<em>Bulan/Tahun Lahir: ${monthName(month)} ${year}</em>`;
          subCell.style.background = '#eee';

          grouped[place][monthYear].forEach(name => {
            const row = birthTable.insertRow();
            row.insertCell(0).innerText = rowNo++;
            row.insertCell(1).innerText = name;
            row.insertCell(2).innerText = capitalize(place);
            const entryObj = attendanceData.find(
              e => e.name === name && (e.place || '-').toLowerCase() === place
            );
            row.insertCell(3).innerText = formatDate(entryObj.dateOfBirth);
          });
        });
    });
}

// ---------------------------
// Render Grouped Tables
// ---------------------------
function renderGroupedTables() {
  [placeGroupTable, monthGroupTable, yearGroupTable, communityGroupTable].forEach(
    t => (t.innerHTML = '')
  );

  const groupedByPlace = {};
  const groupedByMonth = {};
  const groupedByYear = {};
  const groupedByCommunity = {};

  attendanceData.forEach(entry => {
    const date = new Date(entry.dateOfBirth);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const placeKey = (entry.place || '-').trim().toLowerCase();
    const communityKey = (entry.community || '-').trim().toLowerCase();

    (groupedByPlace[placeKey] ||= []).push(entry.name);
    (groupedByMonth[month] ||= []).push(entry.name);
    (groupedByYear[year] ||= []).push(entry.name);
    (groupedByCommunity[communityKey] ||= []).push(entry.name);
  });

  renderGroupedTable(placeGroupTable, groupedByPlace, 'Place');
  renderGroupedTable(monthGroupTable, groupedByMonth, 'Month');
  renderGroupedTable(yearGroupTable, groupedByYear, 'Year');
  renderGroupedTable(communityGroupTable, groupedByCommunity, 'Community');
}

function renderGroupedTable(table, groupedObj, type) {
  let rowNo = 1;
  Object.keys(groupedObj)
    .sort()
    .forEach(key => {
      const row = table.insertRow();
      row.insertCell(0).innerText = rowNo++;
      const participants = [...new Set(groupedObj[key])].reverse();
      row.insertCell(1).innerText = participants.join(', ');
      row.insertCell(2).innerText = type === 'Month' ? monthName(key) : capitalize(key);
      row.insertCell(3).innerText = participants.length;
    });
}

// ===========================
// FORM SUBMIT
// ===========================
form.addEventListener('submit', e => {
  e.preventDefault();

  const name = nameInput.value.trim();
  const place = placeInput.value.trim();
  const dateOfBirth = dateInput.value;
  const phone = phoneInput.value.trim();
  const instagram = instagramInput.value.trim();
  const community = communityInput.value.trim();

  if (!name) return alert("Nama wajib diisi!");

  const phonePattern = /^\d{10,15}$/;
  if (phone && !phonePattern.test(phone)) return alert("Nomor HP harus 10-15 digit!");

  const instagramPattern = /^@?[A-Za-z0-9_.]{1,30}$/;
  if (instagram && !instagramPattern.test(instagram)) return alert("Username IG tidak valid!");

  if (dateOfBirth && new Date(dateOfBirth) > new Date())
    return alert("Tanggal lahir tidak boleh di masa depan!");

  const duplicate = attendanceData.some(
    entry => (phone && entry.phone === phone) || (instagram && entry.instagram === instagram)
  );
  if (duplicate) return alert("Peserta dengan nomor HP atau IG ini sudah ada!");

  attendanceData.push({
    name,
    place,
    dateOfBirth,
    phone,
    instagram,
    community,
    date: new Date()
  });
  localStorage.setItem('attendanceData', JSON.stringify(attendanceData));

  form.reset();
  renderAllData();
  showToast("Absensi berhasil!");
});

// ===========================
// DELETE ROW TABLE (Double Click)
// ===========================
attendanceTable.addEventListener('dblclick', e => {
  const row = e.target.closest('tr');
  if (!row) return;
  const index = row.rowIndex - 1;
  if (confirm("Apakah yakin ingin menghapus data ini?")) {
    attendanceData.splice(index, 1);
    localStorage.setItem('attendanceData', JSON.stringify(attendanceData));
    renderAllData();
  }
});

// ===========================
// UPDATE MONTHLY TABLES
// ===========================
function updateMonthlyTables() {
  monthlyCountTable.innerHTML = '';
  monthlyPercentTable.innerHTML = '';

  const grouped = {};
  attendanceData.forEach(entry => (grouped[entry.name] ||= []).push(new Date(entry.date)));

  Object.keys(grouped).forEach(name => {
    const monthsCount = Array(12).fill(0);
    grouped[name].forEach(d => monthsCount[d.getMonth()]++);

    const total = monthsCount.reduce((a, b) => a + b, 0);

    const rowCount = monthlyCountTable.insertRow();
    rowCount.insertCell(0).innerText = name;
    monthsCount.forEach(m => rowCount.insertCell(-1).innerText = m);
    rowCount.insertCell(-1).innerText = total;

    const rowPercent = monthlyPercentTable.insertRow();
    rowPercent.insertCell(0).innerText = name;
    monthsCount.forEach(m => rowPercent.insertCell(-1).innerText = ((m / total) * 100).toFixed(1) + '%');
    rowPercent.insertCell(-1).innerText = '100%';
  });
}

// ===========================
// DOWNLOAD EXCEL
// ===========================
downloadBtn.addEventListener('click', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('attendanceTable')),
    "Absensi"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('birthTable')),
    "Birth Table"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('monthlyCountTable')),
    "Jumlah Bulanan"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('monthlyPercentTable')),
    "Persentase Bulanan"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('placeGroupTable')),
    "Group Tempat"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('monthGroupTable')),
    "Group Bulan"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('yearGroupTable')),
    "Group Tahun"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.table_to_sheet(document.getElementById('communityGroupTable')),
    "Group Komunitas"
  );
  XLSX.writeFile(wb, "Absensi_KOMBAS.xlsx");
});

// ===========================
// INITIALIZE
// ===========================
renderAllData();