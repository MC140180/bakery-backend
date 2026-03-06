const moment = require('moment-timezone');

module.exports = (req,res,next) => {
    const today = moment().startOf('day');
    const tommorrow = today.clone().add(1, 'day');
    const now = moment().tz('Poland/Warsaw')
    const orderDeadline = moment().startOf('day').add(13, 'hours')
    const realisationDate = moment(req.params.realisationDate).tz('Poland/Warsaw')

    if (realisationDate.isSame(tommorrow)){ //sprawdza czy zamowienie jest na jutro
        if(now.isAfter(orderDeadline)){ //sprawdza czy nie jest po 13
          return  res.send('its too late')
        }
    }

    if (today.isAfter(realisationDate.add(-1, 'day'))) {
      return  res.send('cant place order for the past')
    }

    next()
}