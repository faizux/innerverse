
// Hide menu


var btnstate = 0;
function hide_menu() {
     btnstate += 1;
     if(btnstate == 1) {
      menu_close();
     }
     if(btnstate == 2) {
      menu_open();
       btnstate = 0;
     }
   }
   function menu_close() {
     $("#hidebtn").attr("src","#hideicon");
     $(".hide-entity").attr('visible', true);
   }
   function menu_open() {
      $("#hidebtn").attr("src","#showicon");
      $(".hide-entity").attr('visible', false);
   }













         
 var gargamel = 0;
 function mute_it() {
      gargamel += 1;
      if(gargamel == 1) {
       sound_off();
      }
      if(gargamel == 2) {
        sound_on();
        gargamel = 0;
      }
    }
    function sound_off() {
      $("#sound_button").attr("src","#soicon_off_src");
      $("video").prop('muted', true);
    }
    function sound_on() {
       $("#sound_button").attr("src","#soicon_on_src");
       $("video").prop('muted', false);
    }



    
     AFRAME.registerComponent("img-hov", {
      schema: {
        default: ""
      },
      init: function() {
        var data = this.data;
        var el = this.el;
        var imgvar = document.querySelector("#active1");

        el.addEventListener("mouseenter", function() {
          imgvar.setAttribute("src", "#nav1-hover");
        })
        
        el.addEventListener("mouseleave", function() {
         imgvar.setAttribute("src", "#nav1-active");});

         el.addEventListener("click", function() {
            window.location.href = "./index.html";});
      }


    });
    

   
  // Video1 Playing

   AFRAME.registerComponent('videocontrol1', {
    
    init: function () {


   
 
       let videosrc1 = document.querySelector('#video1');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')

       let videosrcHome = document.querySelector('#Homevideo')
       

       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause();
       videosrc3.pause();
       videosrc4.pause();
       videosrc5.pause();
       videosrc6.pause();
       videosrc7.pause();
       videosrc8.pause();
       videosrc9.pause();
       videosrc10.pause();

       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video2 Playing

   AFRAME.registerComponent('videocontrol2', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video2');
       let videosrc2 = document.querySelector('#video1')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')
       
       let videosrcHome = document.querySelector('#Homevideo')

       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()

       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video3 Playing

   AFRAME.registerComponent('videocontrol3', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video3');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video1')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')
       
       let videosrcHome = document.querySelector('#Homevideo')

       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()

       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video4 Playing

   AFRAME.registerComponent('videocontrol4', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video4');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video1')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')
       
       let videosrcHome = document.querySelector('#Homevideo')

       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()

       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video5 Playing

   AFRAME.registerComponent('videocontrol5', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video5');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video1')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')
       
       let videosrcHome = document.querySelector('#Homevideo')


       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()


       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video6 Playing

   AFRAME.registerComponent('videocontrol6', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video6');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video1')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')
       
       let videosrcHome = document.querySelector('#Homevideo')


       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()

       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video7 Playing

   AFRAME.registerComponent('videocontrol7', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video7');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video1')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')


       let videosrcHome = document.querySelector('#Homevideo')
       

       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()

       videosrcHome.pause();

     
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video8 Playing

   AFRAME.registerComponent('videocontrol8', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video8');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video1')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video10')


       let videosrcHome = document.querySelector('#Homevideo')
       

       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()

       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   


    
   // Video9 Playing

   AFRAME.registerComponent('videocontrol9', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video9');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video1')
       let videosrc10 = document.querySelector('#video10')

       let videosrcHome = document.querySelector('#Homevideo')
       

       let videoplayer = () => {
       videosrc1.play();
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()


       videosrcHome.pause();

       
       }

       this.el.addEventListener('click', videoplayer);
    }});
   



    
   // Video10 Playing

   AFRAME.registerComponent('videocontrol10', {
    
    init: function () {
 
       let videosrc1 = document.querySelector('#video10');
       let videosrc2 = document.querySelector('#video2')
       let videosrc3 = document.querySelector('#video3')
       let videosrc4 = document.querySelector('#video4')
       let videosrc5 = document.querySelector('#video5')
       let videosrc6 = document.querySelector('#video6')
       let videosrc7 = document.querySelector('#video7')
       let videosrc8 = document.querySelector('#video8')
       let videosrc9 = document.querySelector('#video9')
       let videosrc10 = document.querySelector('#video1')

       let videosrcHome = document.querySelector('#Homevideo')
       

       let videoplayer = () => {
       videosrc1.play();       
       videosrc1.currentTime = 0;
       videosrc2.pause()
       videosrc3.pause()
       videosrc4.pause()
       videosrc5.pause()
       videosrc6.pause()
       videosrc7.pause()
       videosrc8.pause()
       videosrc9.pause()
       videosrc10.pause()


       videosrcHome.pause();

       }

       this.el.addEventListener('click', videoplayer);
    }});
   


  