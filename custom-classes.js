// User-defined class management and corrected single-status attendance display.
function render() {
  populateClasses();
  renderDashboard();
  renderStudents();
  renderAttendance();
  renderReports();
}

function renderDashboard() {
  const daily = attendanceFor(today);
  const values = Object.values(daily);
  const present = values.filter(status => status === 'present').length;
  const late = values.filter(status => status === 'late').length;
  const absent = values.filter(status => status === 'absent').length;
  $('#total-students').textContent = students.length;
  $('#present-today').textContent = present + late;
  $('#late-today').textContent = late;
  $('#absent-today').textContent = absent;
  $('#present-rate').textContent = students.length ? Math.round((present + late) / students.length * 100) + '%' : '0%';

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  $('#weekly-bars').innerHTML = days.map((day, index) => {
    const rate = [84, 91, 78, 94, 88, 72, 90][index];
    return `<div class="bar-group"><div class="bar present" style="height:${rate}%"></div><div class="bar absent" style="height:${100 - rate}%"></div><span class="bar-label">${day}</span></div>`;
  }).join('');

  const needsAttention = students.map(student => ({ student, ...stat(student) }))
    .filter(item => item.total > 0 && item.rate < 75).slice(0, 3);
  $('#attention-list').innerHTML = needsAttention.length ? needsAttention.map(item => `
    <div class="attention-row">
      <div class="student-cell">${avatar(item.student)}<div>${item.student.name}<small>${item.student.class}</small></div></div>
      <span>${item.student.sid}</span><div class="mini-progress"><i style="width:${item.rate}%"></i></div>
      <span class="rate low">${item.rate}%</span>
      <button class="email-attention" data-email-attention="${item.student.id}">Email</button>
    </div>`).join('') : '<div class="empty">No students currently need attendance support.</div>';
}

function openModal(student) {
  if (!classes.length) {
    toast('Create a class before adding a student.');
    goto('students');
    return;
  }
  $('#student-form').reset();
  populateClasses();
  $('#edit-id').value = '';
  $('#modal-title').textContent = 'Add student';
  if (student) {
    $('#modal-title').textContent = 'Edit student';
    $('#edit-id').value = student.id;
    $('#student-name').value = student.name;
    $('#student-id').value = student.sid;
    $('#student-email').value = student.email;
    $('#student-class').value = student.class;
  }
  $('#student-modal').classList.remove('hidden');
}

function addClass() {
  const input = $('#new-class-name');
  const name = input.value.trim();
  if (!name) return;
  if (classes.some(item => item.toLowerCase() === name.toLowerCase())) {
    toast('That class already exists.');
    return;
  }
  classes.push(name);
  input.value = '';
  save();
  render();
  toast(`${name} has been added.`);
}

$('#add-class').onclick = addClass;
$('#new-class-name').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addClass();
  }
});

document.addEventListener('click', event => {
  const remove = event.target.closest('[data-remove-class]');
  if (!remove) return;
  const name = remove.dataset.removeClass;
  if (students.some(student => student.class === name)) {
    toast('Move or remove students from this class before deleting it.');
    return;
  }
  classes = classes.filter(item => item !== name);
  save();
  render();
  toast(`${name} has been removed.`);
});

document.addEventListener('click', event => {
  const emailButton = event.target.closest('[data-email-attention]');
  if (!emailButton) return;
  const student = students.find(item => item.id === emailButton.dataset.emailAttention);
  if (!student?.email) {
    toast('No email address is saved for this student.');
    return;
  }
  const attendance = stat(student);
  const subject = `Smart Attendance: support for ${student.name}`;
  const body = `Dear ${student.name},\n\nOur attendance record shows your current attendance rate is ${attendance.rate}%. Please contact your teacher if you need support.\n\nKind regards,\nSmart Attendance`;
  window.location.href = `mailto:${encodeURIComponent(student.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

render();
