// Hero slider
(function(){
  var slider = document.getElementById('hSliderWrap');
  if(!slider) return;

  var slides = slider.querySelectorAll('.slide');
  var dots = slider.querySelectorAll('.h-dot');
  var cur = 0;
  var timer;
  if(!slides.length) return;

  function go(n){
    cur = (n + slides.length) % slides.length;
    slides.forEach(function(slide, i){
      slide.classList.toggle('on', i === cur);
    });
    dots.forEach(function(dot, i){
      dot.classList.toggle('h-dot-a', i === cur);
    });
  }

  function resetTimer(){
    clearInterval(timer);
    timer = setInterval(function(){ go(cur + 1); }, 6000);
  }

  window.hSlide = function(direction){
    go(cur + direction);
    resetTimer();
  };

  dots.forEach(function(dot, i){
    dot.addEventListener('click', function(){
      if(i < slides.length){
        go(i);
        resetTimer();
      }
    });
  });

  resetTimer();
})();

// Hero image crossfade
(function(){
  var el = document.getElementById('heroImgMain');
  if(!el) return;
  var faded = false;
  setInterval(function(){ faded = !faded; el.classList.toggle('faded', faded); }, 3500);
})();

// Reviews carousel
(function(){
  var carousel = document.querySelector('.reviews-carousel');
  if(!carousel) return;

  var viewport = carousel.querySelector('.reviews-viewport');
  var cards = Array.prototype.slice.call(carousel.querySelectorAll('.review-card'));
  var dotsWrap = carousel.querySelector('.reviews-dots');
  var prev = carousel.querySelector('.reviews-arrow-prev');
  var next = carousel.querySelector('.reviews-arrow-next');
  if(!viewport || !cards.length) return;

  var index = 0;
  var timer;

  function visibleCount(){
    if(window.innerWidth <= 640) return 1;
    if(window.innerWidth <= 1024) return 2;
    return 3;
  }

  function pageCount(){
    return Math.max(1, cards.length - visibleCount() + 1);
  }

  function cardStep(){
    var first = cards[0];
    var styles = window.getComputedStyle(carousel.querySelector('.reviews-grid'));
    var gap = parseFloat(styles.columnGap || styles.gap) || 0;
    return first.getBoundingClientRect().width + gap;
  }

  function go(to, behavior){
    index = (to + pageCount()) % pageCount();
    viewport.scrollTo({
      left: cardStep() * index,
      behavior: behavior || 'smooth'
    });
    updateDots();
  }

  function updateDots(){
    var dots = dotsWrap.querySelectorAll('.reviews-dot');
    dots.forEach(function(dot, i){
      dot.classList.toggle('active', i === index);
      dot.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
  }

  function buildDots(){
    dotsWrap.innerHTML = '';
    for(var i = 0; i < pageCount(); i++){
      (function(dotIndex){
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'reviews-dot';
        dot.setAttribute('aria-label', 'Показати відгук ' + (dotIndex + 1));
        dot.addEventListener('click', function(){
          go(dotIndex);
          resetTimer();
        });
        dotsWrap.appendChild(dot);
      })(i);
    }
    updateDots();
  }

  function resetTimer(){
    clearInterval(timer);
    timer = setInterval(function(){
      go(index + 1);
    }, 5000);
  }

  if(prev) prev.addEventListener('click', function(){
    go(index - 1);
    resetTimer();
  });

  if(next) next.addEventListener('click', function(){
    go(index + 1);
    resetTimer();
  });

  viewport.addEventListener('scroll', function(){
    if(viewport.scrollWidth <= viewport.clientWidth) return;
    var nearest = Math.round(viewport.scrollLeft / cardStep());
    if(nearest !== index && nearest >= 0 && nearest < pageCount()){
      index = nearest;
      updateDots();
    }
  }, {passive:true});

  carousel.addEventListener('mouseenter', function(){ clearInterval(timer); });
  carousel.addEventListener('mouseleave', resetTimer);
  carousel.addEventListener('focusin', function(){ clearInterval(timer); });
  carousel.addEventListener('focusout', resetTimer);
  window.addEventListener('resize', function(){
    if(index >= pageCount()) index = pageCount() - 1;
    buildDots();
    go(index, 'auto');
  });

  buildDots();
  resetTimer();
})();
