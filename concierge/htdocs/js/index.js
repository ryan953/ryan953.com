var SECOND_AS_MS = 1000;

function setRateLimitWarning() {
  Storage.setItem('rate-limited', 'true');
  Storage.setItem('last-response', +new Date());
}

function isRateLimited() {
  return Storage.getItem('rate-limited') === 'true';
}

function clearRateLimitWarning() {
  Storage.setItem('rate-limited', 'false');
  Storage.setItem('last-response', +new Date());
}

function getTimeoutDuration() {
  return isRateLimited()
    ? 5 * 60 * SECOND_AS_MS
    : 60 * SECOND_AS_MS;
}

function getMaxAgeDuration() {
  return isRateLimited()
    ? 2 * 60 * SECOND_AS_MS
    : 60 * SECOND_AS_MS;
}

function requestAllStops() {
  var now = +new Date();
  var stops = JSON.parse(Storage.getItem('stops') || '[]');
  stops.forEach(function(stop) {
    var data = loadStopcodeData(stop);
    if (
      !data
      || data && !data.success
      || data && now - data.timestamp > getMaxAgeDuration()
      ) {
      requestStopCode(stop, function(data) {
        clearRateLimitWarning();
        renderLastUpdated();
        saveStopcodeData(stop, data);
        renderAll();
      }, function() {
        setRateLimitWarning();
        renderLastUpdated();
      });
    }
  });
  console.log('next update in', getTimeoutDuration(), 'age should be', getMaxAgeDuration());
  setTimeout(requestAllStops, getTimeoutDuration());
}

function requestStopCode(stop, onSuccess, onError) {
  var url = '/muni.php?command=StopMonitoring&stopcode=' + stop.id
  ajax(url, function(apiResponse) {
    onSuccess(marshalResponse(apiResponse));
  }, onError);
}

function marshalResponse(apiResponse) {
  var timestamp = apiResponse.ServiceDelivery.ResponseTimestamp;
  var stopVisits = apiResponse.ServiceDelivery.StopMonitoringDelivery.MonitoredStopVisit;
  if (stopVisits.length) {
    return {
      success: true,
      timestamp: +new Date(timestamp),
      times: stopVisits.slice(0, 3).map(function(visit) {
        var journey = visit.MonitoredVehicleJourney;
        return {
          timestamp: +new Date(visit.RecordedAtTime),
          destination: journey.DestinationName,
          ata: +new Date(journey.MonitoredCall.AimedArrivalTime),
          eta: +new Date(journey.MonitoredCall.ExpectedArrivalTime),
        }
      }),
    }
  } else {
    return {
      success: false,
      timestamp: +new Date(timestamp),
      times: [],
    };
  }
}

function saveStopcodeData(stop, data) {
  Storage.setItem('stop-' + stop.id, JSON.stringify(data || null));
}

function loadStopcodeData(stop) {
  return JSON.parse(Storage.getItem('stop-' + stop.id) || 'null');
}

function renderDirectionNode(stop) {
  return HTML.createNode('div', {
    className: 'dir',
    innerText: stop.direction === 'OB' ? 'Out' : 'In',
  });
}

function renderWait(stop, data, now, isFirst) {
  var time = HTML.createNode('i', {
    className: 'hl regular-weight',
    'data-time-abs': data.eta,
    // 'data-time-late': stop.late,
    // 'data-time-rush': stop.rush,
  });
  var div = HTML.createNode('div', {
    className: 'when int-str-pair',
    children: [
      time,
      document.createTextNode('min')
    ]
  });

  renderDate(time);
  return div;
}

function renderStop(stop, data) {
  var children = [renderDirectionNode(stop)];
  if (data) {
    var now = +new Date();
    for (var i in data.times) {
      var time = data.times[i];
      children.push(renderWait(stop, time, now, i === '0'));
    }
  }

  return HTML.createNode('li', {
    className: 'line-stop thin',
    children: children,
  });
}

function renderAll() {
  var stops = JSON.parse(Storage.getItem('stops') || '[]');
  
  var children = [];  
  var lineNum = null;
  stops.forEach(function(stop) {
    if (!lineNum || lineNum !== stop.lineNum) {
      children.push(HTML.createNode('li', {
        className: 'int-str-pair',
        children: [
          HTML.createNode('small', {
            className: 'line hl',
            innerText: stop.lineNum,
          }),
          HTML.createNode('small', {
            className: 'line thin',
            innerText: stop.lineName,
          }),
        ],
      }));
      lineNum = stop.lineNum;
    }
    var data = loadStopcodeData(stop);
    children.push(renderStop(stop, data));
  });

  var stopList = document.getElementById('stop-list');
  HTML.updateNode(stopList, {
    children: children,
  });
}

function renderLastUpdated() {
  document.getElementById('last-updated').setAttribute('data-time-abs', +new Date());
  document.getElementById('rate-limited').classList.toggle('hidden', !isRateLimited());
  refreshDates();
}

function renderDate(elem) {
  var now = +new Date();
  var duration = elem.getAttribute('data-time-abs') - now;
  var durationMin = Math.floor(duration / 1000 / 60);
  if (elem.hasAttribute('data-time-abs')) {
    durationMin = Math.abs(durationMin);
  }
  elem.innerHTML = durationMin;

  var late = parseInt(elem.getAttribute('data-time-late') || '0', 10);
  var rush = parseInt(elem.getAttribute('data-time-rush') || '0', 10);
  if (late && durationMin <= late) {
    elem.parentElement.classList.add('late');
    elem.parentElement.classList.remove('rush');
  } else if (rush && durationMin <= rush) {
    elem.parentElement.classList.remove('late');
    elem.parentElement.classList.add('rush');
  } else {
    elem.parentElement.classList.remove('late', 'rush');
  }
}

function refreshDates() {
  Array.from(document.getElementsByTagName('i')).forEach(renderDate);

  setTimeout(refreshDates, 10 * SECOND_AS_MS);
}

var pre = document.getElementById('debug');
function debug(message) {
  pre.innerText += message + '\n';
}

debug("Starting up...");
debug(+new Date());
renderAll();
requestAllStops();
refreshDates();