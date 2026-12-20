(function (global) {
  'use strict';

  function toMinutes(timeStr) {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  }
  function toTimeString(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return pad(h) + ':' + pad(m);
  }
  function makeDelivery(id, customerName, location, startTime, endTime) {
    return { id, customerName, location, startTime, endTime };
  }

  /* Larger default dataset (14 deliveries) for a meaningful timeline + heap tree */
  function getSampleDeliveries() {
    return [
      makeDelivery('D1',  'Ali Raza',      'Gulgasht',         toMinutes('09:00'), toMinutes('10:00')),
      makeDelivery('D2',  'Sara Khan',     'Cantt',            toMinutes('09:30'), toMinutes('10:30')),
      makeDelivery('D3',  'Usman Tariq',   'Bosan Road',       toMinutes('10:00'), toMinutes('11:00')),
      makeDelivery('D4',  'Hina Aslam',    'Shah Rukn-e-Alam', toMinutes('10:30'), toMinutes('11:30')),
      makeDelivery('D5',  'Bilal Ahmed',   'Mumtazabad',       toMinutes('11:00'), toMinutes('12:00')),
      makeDelivery('D6',  'Ayesha Malik',  'New Multan',       toMinutes('09:00'), toMinutes('09:45')),
      makeDelivery('D7',  'Kamran Shah',   'Chungi No. 9',     toMinutes('09:15'), toMinutes('10:15')),
      makeDelivery('D8',  'Nadia Iqbal',   'Shah Shamas',      toMinutes('10:00'), toMinutes('10:45')),
      makeDelivery('D9',  'Omar Farooq',   'Garden Town',      toMinutes('10:45'), toMinutes('11:45')),
      makeDelivery('D10', 'Rabia Noor',    'Model Town',       toMinutes('11:15'), toMinutes('12:15')),
      makeDelivery('D11', 'Sohail Abbas',  'Dera Adda',        toMinutes('09:45'), toMinutes('10:30')),
      makeDelivery('D12', 'Tania Riaz',    'Qasim Belt',       toMinutes('11:30'), toMinutes('12:30')),
      makeDelivery('D13', 'Usman Ali',     'Khawaja Fareed',   toMinutes('10:15'), toMinutes('11:00')),
      makeDelivery('D14', 'Vania Saeed',   'Wapda Town',       toMinutes('09:30'), toMinutes('10:00')),
    ];
  }

  global.Model = {
    toMinutes, toTimeString, makeDelivery, getSampleDeliveries,
  };
})(window);