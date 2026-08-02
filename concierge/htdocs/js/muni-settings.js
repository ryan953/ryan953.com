function renderOption(label, value) {
  return createNode('option', {
    innerText: label,
    value: value,
  });
}

function idSorter(a, b) {
  var aIdNum = parseInt(a.id, 10);
  var bIdNum = parseInt(b.id, 10);
  if (aIdNum > 0 && bIdNum > 0) {
    return aIdNum - bIdNum;
  } else if (aIdNum > 0 && bIdNum > 0) {
    return aIdNum > 0 ? aIdNum : bIdNum;
  } else {
    return a.id.localeCompare(b.id);
  }
}

function nameSorter(a, b) {
  return a.name.localeCompare(b.name);
}

function fetchMuniLines(onSuccess, onError) {
  var url = '/muni.php?command=lines';
  ajax(url, function(apiResponse) {
    onSuccess(marshalLinesResponse(apiResponse));
  }, onError);
}

function marshalLinesResponse(apiResponse) {
  return apiResponse.map(function(line) {
    return {
      id: line.Id,
      name: line.Name,
    };
  });
}

function renderMuniLines(lines) {
  var sorted = lines.sort(idSorter);
  console.log({lines, sorted});

  HTML.updateNode(selectRoute, {
    value: '',
    children: [
      HTML.createNode('option', {innerText: '', value: ''})
    ].concat(
      sorted.map(function(line) {
        return HTML.createNode('option', {
          innerText: line.id + ' ' + line.name,
          value: line.id + '|' + line.name,
        });
      })
    ),
  });
}

function marshalStopsResponse(apiResponse) {
  var stopMap = {};
  apiResponse.journeyPatterns.forEach(function(pattern) {
    pattern.PointsInSequence.StopPointInJourneyPattern.forEach(function(point) {
      stopMap[point.ScheduledStopPointRef] = {
        id: point.ScheduledStopPointRef,
        name: point.Name,
        direction: pattern.DirectionRef,
      };
    });
    pattern.PointsInSequence.TimingPointInJourneyPattern.forEach(function(point) {
      stopMap[point.ScheduledStopPointRef] = {
        id: point.ScheduledStopPointRef,
        name: point.Name,
        direction: pattern.DirectionRef,
      };
    });
    
  });
  var stops = [];
  for (var id in stopMap) {
    stops.push(stopMap[id]);
  }
  return stops;
}

function fetchLineStops(lineId, onSuccess, onError) {
  var url = '/muni.php?command=patterns&line_id=' + lineId
  ajax(url, function(apiResponse) {
    onSuccess(marshalStopsResponse(apiResponse));
  }, onError);
}

function renderRouteStops(stops, direction) {
  var filteredStops = stops.filter(function(stop) {
    return stop.direction === direction;
  }).sort(nameSorter);

  HTML.updateNode(selectStop, {
    value: '',
    children: [
      HTML.createNode('option', {innerText: '', value: ''})
    ].concat(
      filteredStops.map(function(stop) {
        return HTML.createNode('option', {
          innerText: stop.name,
          value: stop.id + '|' + stop.name,
        });
      })
    )
  });  
}

function renderPickedStop(stop) {
  document.getElementById('selected-stop').value = stop.id;
}

function renderTable() {
  var stops = JSON.parse(Storage.getItem('stops') || '[]');

  HTML.updateNode(tableBody, {
    children: stops.map(function(stop, index) {
      return HTML.createNode('tr', {
        children: [
          HTML.createNode('td', {
            innerText: stop.id
          }),
          HTML.createNode('td', {
            children: [
              HTML.createNode('span', {
                className: 'hl',
                innerText: stop.lineNum,
              }),
              HTML.createNode('span', {
                className: 'thin',
                innerText: stop.lineName,
              }),
            ],
          }),
          HTML.createNode('td', {
            innerText: stop.direction === 'OB' ? 'Out' : 'In'
          }),
          HTML.createNode('td', {
            className: 'thin',
            innerText: stop.street,
          }),
          HTML.createNode('td', {
            children: [
              HTML.createNode('button', {
                innerText: 'delete',
                onClick: function() {
                  stops.splice(index, 1);
                  Storage.setItem('stops', JSON.stringify(stops));
                  renderTable();
                },
              }),
            ]
          })
        ],
      });
    }),
  });
}

var selectRoute = document.getElementById('select-route')
var selectDirection = document.getElementById('select-direction');
var selectStop = document.getElementById('select-stop');
var selectedStop = document.getElementById('selected-stop');
var formChooseStop = document.getElementById('choose-stop');
var tableBody = document.getElementById('table-body');

function init() {
  renderTable();

  fetchMuniLines(function(lines) {
    renderMuniLines(lines);
    selectRoute.disabled = false;
  }, function(e) { console.log('ERROR!', e); });

  selectRoute.addEventListener('change', function(event) {
    selectDirection.value = '';
    selectStop.value = '';
    selectedStop.value = '';

    if (event.target.value === '') {
      return;
    }

    selectDirection.disabled = false;
  });

  selectDirection.addEventListener('change', function() {
    selectStop.value = '';
    selectedStop.value = '';

    if (event.target.value === '') {
      return;
    }
    
    selectStop.disabled = true;
    var lineParts = selectRoute.value.split('|'); 
    fetchLineStops(lineParts[0], function(stops) {
      renderRouteStops(stops, selectDirection.value);
      selectStop.disabled = false;
    }, function(e) { console.log(e); });
  });

  selectStop.addEventListener('change', function(event) {
    var stopParts = event.target.value.split('|');
    selectedStop.value = stopParts[0];
  });

  formChooseStop.addEventListener('submit', function(event) {
    event.preventDefault();
    var stops = JSON.parse(Storage.getItem('stops') || '[]');
    var lineParts = selectRoute.value.split('|');
    var stopParts = selectStop.value.split('|');
    stops.push({
      lineNum: lineParts[0],
      lineName: lineParts[1],
      direction: selectDirection.value,
      id: stopParts[0],
      street: stopParts[1],
    });
    stops.sort(idSorter);
    Storage.setItem('stops', JSON.stringify(stops));

    renderTable();
  });
}

init();