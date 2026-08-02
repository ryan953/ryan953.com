var Storage = {
  _cache: {},
  prefix: 'concierge::',
  getItem: function(name) {
    var found = localStorage.getItem(this.prefix + name)
    if (found !== null && found !== undefined) {
      return found;
    } else {
      return Storage._cache[name];
    }
  },
  setItem: function(name, value) {
    try {
      localStorage.setItem(this.prefix + name, value);
    } catch (error) {
      Storage._cache[name] = value;
    }
  }
}

function ajax(url, onSuccess, onError) {
  var xhr = new XMLHttpRequest();
  xhr.open("GET", url);
  xhr.onload = function() {
    try {
      onSuccess(JSON.parse(xhr.responseText));
    } catch (error) {
      console.error(error);
      onError(xhr.responseText);
    }
  };
  xhr.onerror = function() {
    console.error('XHR Error');
    onError(xhr.responseText);
  };
  xhr.send();
}

var HTML = {
  clearChildren: function(node) {
    if (!node || !node.children) {
      return;
    }
    while (node.children.length) {
      var child = node.children[0];
      node.removeChild(child);
    }
  },

  createNode: function(type, props) {
    var node = document.createElement(type);
    HTML.updateNode(node, props);
    return node;
  },

  updateNode: function(node, props) {
    if (!node) {
      return;
    }
    var knownProps = ['className', 'innerText', 'innerHTML', 'value'];
    Object.keys(props).forEach(function(key) {
      if (key === 'children') {
        HTML.clearChildren(node);
        props.children.forEach(function(child) {
          node.appendChild(child);
        });
      } else if (key === 'onClick') {
        node.addEventListener('click', props.onClick);
      } else if (knownProps.indexOf(key) >= 0) {
        node[key] = props[key];
      } else {
        node.setAttribute(key, props[key]);
      }
    });
  },
};
