
$(function(){


      var switchedOnList = [];
      $('.buttons').hide();
      $("#device-resources").change(function(){

           if($(this).val() != 0){
              $('.buttons').show();

              if(switchedOnList.indexOf($(this).val()) != -1){
                  $('#switchon-bt').text('Connect');
              } else {
                  $('#switchon-bt').text('Switch On');
              }

           } else {
              $('.buttons').hide();
           }
      });

      function onPoincareZoom(){

             if(d3.event.scale == 1){
                 xPP.domain([0,2.0])
                 yPP.domain([0,2.0])
             }

            pScaling = d3.event.scale;

            graphPP.select(".x.axis").call(d3.svg.axis().scale(xPP).orient("bottom").ticks(5));
            graphPP.select(".y.axis").call(d3.svg.axis().scale(yPP).orient("left").ticks(5));

            if(starts){     

                 drawCirclesOnPoincarePlot();

                 drawLinesOnPoincarePlot();

                 if(d3.mean(rrEven) != "NaN"){
                   ellipsePP.selectAll("ellipse.hrvellipse").remove();
                     ellipsePP
                     .append("ellipse")
                     .attr("cx",xPP(d3.mean(rrEven)))
                     .attr("cy",yPP(d3.mean(rrOdd)))
                     .attr("rx",eH * d3.event.scale)
                     .attr("ry",eW * d3.event.scale)
                     .attr("transform","rotate(45," + xPP(d3.mean(rrEven)) + "," + yPP(d3.mean(rrOdd)) + ")")
                     .attr("class","hrvellipse")
                  }
                   
                 
            }

                                       
      }

      function drawCirclesOnPoincarePlot(){

          circlesPP.selectAll("circle.hrvcircle").remove();
        
          circlesPP.selectAll(".circles")
                 .data(poincarePoints)
                 .enter()
                 .append("circle")
                 .attr("class","hrvcircle")
                 .attr("r",3.5)
                 .style("fill",function(d){ 
                    if(pvcEventIndices.indexOf(d.oddIndex) != -1 || pvcEventIndices.indexOf(d.evenIndex) != -1){ 
                      return "red"; 
                    } else {
                      return "blue";
                    } 
                  })
                 .attr("cx",function(d){ return xPP(d.odd);})
                 .attr("cy",function(d){ return yPP(d.even);})

      }

      function drawLinesOnPoincarePlot(){

    
          // Remove the old paths on redraw path
          pathPP.selectAll("path.hrvline").remove();
         
          values = rrOdd.sort(function(a, b){return a-b});
          oddMean = d3.mean(rrOdd);
          evenMean = d3.mean(rrEven);
         
          var data = []
           for ( i = 0; i < values.length; i++){
                data.push({x:values[i],y:(-1 * values[i]) + (oddMean + evenMean)});  
           }
          

          pathPP
             .append("path")
             .data([data])
             .attr("class","hrvline")
             .style("stroke-dasharray", ("4,4"))
             .style("stroke","green")
             .attr("d",linePP)


        
          data = [];
          for (i = 0; i < values.length; i++){
                data.push({x:values[i],y:values[i] + (oddMean - evenMean) });
          }

          pathPP
           .append("path")
           .data([data])
           .attr("class","hrvline")
           .style("stroke-dasharray", ("4,4"))
           .style("stroke","green")
           .attr("d",linePP)

       

      }

      function drawEllipseOnPoincarePlot(cx,cy,rx,ry){

          //console.log("Hello: Start")
          //console.log("CX: " + cx)
          //console.log("CY: " + cy)
          //console.log("RX: " + rx)
          //console.log("RY: " + ry)
          //console.log("PScaling : " + pScaling)

           ellipsePP.selectAll("ellipse.hrvellipse").remove();
           ellipsePP
             .append("ellipse")
             .attr("cx",xPP(cx))
             .attr("cy",yPP(cy))
             .attr("rx",rx * pScaling)
             .attr("ry",ry * pScaling)
             .attr("transform","rotate(45," + xPP(cx) + "," + yPP(cy) + ")")
             .attr("class","hrvellipse")

      }

      function renderPoincarePlot(w,h,graphId){

          var margin = {top: 10, right: 10, bottom: 20, left: 40};
          var width = w - margin.left - margin.right;
          var height = h - margin.top - margin.bottom - 20;

          var x = d3.scale.linear()
                  .domain([0.0, 2.0])
                      .range([0, width]);

          var y = d3.scale.linear()
                .domain([0.0,2.0])
                  .range([height, 0]);


          var line = d3.svg.line()
                     .x(function(d,i){ return x(d.x)})
                     .y(function(d,i){ return y(d.y)});

          var zoom = d3.behavior.zoom()
                   .x(x)
                   .y(y)
                   .scaleExtent([1, 30])
                   .on("zoom", onPoincareZoom);

            var chX = 50;
            var chY = 10;


            var xAxis = d3.svg.axis().scale(x).orient("bottom").ticks(5)
            var yAxis = d3.svg.axis().scale(y).orient("left").ticks(5)
          
            var graph =  d3.select("#" + graphId).append("svg")
                     .attr("id",graphId)      
                      .attr("viewBox","0 0 325 320")
                      .attr("preserveAspectRatio","xMidYMid")
                      .append("g")
                       .attr("transform", "translate(" + chX + "," + chY + ")")

              graph.append("defs").append("clipPath")
                   .attr("id", "poincareclip")
                     .append("rect")
                     .attr("transform","translate(10,0)")
                     .attr("width",width)
                     .attr("height",height)

                  graph.append("rect")
                   .attr("width", width )
                   .attr("height", height )
                   .attr("transform","translate(10,0)")
                   .style("fill", "none")
                   .style("pointer-events", "all");


                   graph.append("g")
                    .attr("class", "x axis")
                    .attr("transform", "translate(10," + (height + 10) + ")")
                    .call(xAxis); 

                  graph.append("g")
                      .attr("class", "grid")
                      .attr("transform", "translate(10," + height + ")")
                      .call(xAxis
                          .tickSize(-height, 0, 0)
                          .tickFormat("")
                      )

                    graph.append("text")
                        .attr("class","xlabel")
                        .attr("x", width/2)
                        .attr("y", height + margin.bottom + 25)
                        .style("text-anchor", "middle")
                        .text("RR (i)");


                graph.append("g")
                     .attr("class", "y axis")
                     .call(yAxis);

                  graph.append("text")
                     .attr("class", "ylabel")
                     .attr("transform", "rotate(-90)")
                     .attr("x", -height/2)
                     .attr("y", 0 - margin.left - 5)
                     .attr("dy", ".71em")
                     .style("text-anchor", "middle")
                     .text("RR (i+1)"); 


                graph.append("g")            
                       .attr("class", "grid")
                         .attr("transform", "translate(10,0)")
                         .call(yAxis
                            .tickSize(-width, 0, 0)
                              .tickFormat("")
                        )

            
                var container = graph.append("g")
                                     .attr("class","poincaregraph");

                  graph.call(zoom)

                  var circles = container.append("g")
                                         .attr("clip-path", "url(#poincareclip)")
                                         .attr("class","circles");
                                         

                  var paths =  container.append("g")
                                        .attr("clip-path", "url(#poincareclip)")
                                        .attr("class","lines");
                                        

                  var ellipse = container.append("g")
                                         .attr("clip-path", "url(#poincareclip)")
                                         .attr("class","ellipse");
                                  

                   
              return [x,y,graph,circles,paths,ellipse,line];
      }

      function onWindowResize(){
           d3.selectAll(".poincaregraph").remove();



           var container = graphPP.append("g")
                                  .attr("class","poincaregraph");

            circlesPP = container.append("g")
                               .attr("clip-path", "url(#poincareclip)")
                               .attr("class","circles");

            pathPP =  container.append("g")
                               .attr("clip-path", "url(#poincareclip)")
                               .attr("class","lines")
                  
            ellipsePP = container.append("g")
                                 .attr("clip-path", "url(#poincareclip)")
                                 .attr("class","ellipse")

            drawCirclesOnPoincarePlot(); 
            drawLinesOnPoincarePlot(); 

             if(d3.mean(rrEven) != "NaN" && starts){
                   ellipsePP.selectAll("ellipse.hrvellipse").remove();
                     ellipsePP
                     .append("ellipse")
                     .attr("cx",xPP(d3.mean(rrEven)))
                     .attr("cy",yPP(d3.mean(rrOdd)))
                     .attr("rx",eH * pScaling)
                     .attr("ry",eW * pScaling)
                     .attr("transform","rotate(45," + xPP(d3.mean(rrEven)) + "," + yPP(d3.mean(rrOdd)) + ")")
                     .attr("class","hrvellipse")
           } 


     }

      var timer;
      function hideTooltip(){
         div.transition()    
            .duration(200)    
            .style("opacity", 0); 
      }

      function drawPvcMarkers(){

              pvcMarkerRR.selectAll("circle.pvcEvent").remove();

              pvcMarkerRR.selectAll(".pvcEventMarker")
                 .data(pvcEvents)
                 .enter()
                 .append("circle")
                 .attr("class","pvcEvent")
                 .attr("r",3.5)
                 .style("fill","green")
                 .attr("cx",function(d){ return xRR(d.index);})
                 .attr("cy",function(d){ return yRR(minYRR - 0.05);})
                 .on("mouseover", function(d) {  
                      clearTimeout(timer); 
                      div.transition()    
                          .duration(200)    
                          .style("opacity", .9);    
                      div .html("<b>PVC Event</b>  --- " + d.counter + "<br/> <b>RR Value</b> --- " + d.value + "<br/> <b>RR Interval</b> --- " + d.index)  
                          .style("left", (d3.event.pageX + 10) + "px")   
                          .style("top", (d3.event.pageY - 28) + "px");  
                       timer = setTimeout(hideTooltip,2000);
                      }
                      )          
                  .on("mouseout", function(d) {   
                      div.transition()    
                          .duration(500)    
                          .style("opacity", 0); 
                  });
      }

      function onScroll(){

          if(minXRR != 0 || rrIndex > rrSamples){

                 scrolling = true;
                 minXRR = minXRR - d3.event.dx;
                 maxXRR = maxXRR - d3.event.dx;

                 if(minXRR < 0){
                    minXRR = 0;
                    maxXRR = rrSamples;
                 
                 }

                 if(maxXRR > rrIndex){
                    maxXRR = rrIndex;
                    minXRR = rrIndex - rrSamples + 1;
                    scrolling = false;
                 }

                 subDataRR = dataRR.slice(minXRR,maxXRR + 1);
                 
                 minYRR = d3.min(subDataRR, function(d){ return d.value;});
                 maxYRR = d3.max(subDataRR, function(d){ return d.value;});

                 changeYdomain(yRR,minYRR - 0.1,maxYRR + 0.1)

                 xRR.domain([minXRR, maxXRR]);
                 animateXAxis(rrXAxis,xRR,0);
                 animateYAxis(graphRR,yRR,0);
                 animateLine2(pathRR,lineRR,0);
                 drawPvcMarkers();
             } 
      }

      function renderRRIntervalGraph(minX,maxX,minY,maxY,w,h, graphId, windowSize, data){

              var margin = {top: 10, right: 10, bottom: 20, left: 40};
              var width = w - margin.left - margin.right;
              var height = h - margin.top - margin.bottom;

              var x = d3.scale.linear()
                      .domain([minX, maxX])
                          .range([0, width]);

                var y = d3.scale.linear()
                    .domain([minY,maxY])
                      .range([height, 0]);

              var line = d3.svg.line()
                       .interpolate("basis")
                           .x(function(d, i) { return x(d.index); })
                             .y(function(d, i) { return y(d.value); });


              var chX = 40;
              var chY = 10;
    
              var graph =  d3.select("#" + graphId).append("svg")
                     .attr("id",graphId)      
                     .attr("viewBox","0 0 1150 250")
                     .attr("preserveAspectRatio","xMidYMid")
                     .append("g")
                     .attr("transform", "translate(" + chX + "," + chY + ")")

                 graph.append("defs").append("clipPath")
                   .attr("id", "clip")
                     .append("rect")
                     .attr("transform","translate(10,0)")
                     .attr("width", width)
                     .attr("height", height);

                   graph.append("rect")
                   .attr("width", width )
                   .attr("height", height )
                   .attr("transform","translate(10,0)")
                   .style("fill", "none")
                   .style("pointer-events", "all");

                var drag = d3.behavior.drag()
                    .on("drag", onScroll)

                var xaxis = graph.append("g")
                    .attr("class", "x axis")
                    .attr("transform", "translate(10," + (height + 10) + ")")
                    .call(d3.svg.axis().scale(x).orient("bottom").ticks(10)); 

                x.domain([0,windowSize]);

                graph.append("g")
                      .attr("class", "grid")
                      .attr("transform", "translate(10," + height + ")")
                      .call(d3.svg.axis().scale(x).orient("bottom").ticks(10)
                          .tickSize(-height, 0, 0)
                          .tickFormat("")
                      )

                graph.append("text")
                        .attr("class","xlabel")
                        .attr("transform", "translate(" + (width / 2) + " ," + (height + margin.bottom + 25) + ")")
                        .style("text-anchor", "middle")
                        .text("RR Intervals (i = 1,2,...n)");

              graph.append("g")
                    .attr("class", "y axis")
                    .call(d3.svg.axis().scale(y).orient("left").ticks(5));


              graph.append("g")            
                     .attr("class", "grid")
                       .attr("transform", "translate(10,0)")
                       .call(d3.svg.axis().scale(y).orient("left").ticks(5)
                        .tickSize(-width, 0, 0)
                        .tickFormat("")
                       )

              var container = graph.append("g")
                                         .attr("clip-path", "url(#clip)")
                                         .append("g");

              graph.call(drag);
                       

              var path = container.append("g")
                          .attr("clip-path", "url(#clip)")
                          .append("path")
                          .data([data])
                          .attr("class", "line")
                          .style("stroke","red")
                          .attr("d", line);

              var pvcMarkers =  container.append("g")
                              .attr("clip-path", "url(#clip)")
                              .attr("class","pvcEventMarker")

              return [x,y,line,graph,path,xaxis,pvcMarkers];

     }


     


      // 
      var isActive = true;

      // Graphs Rendering 

      var gwidth = 1100;
      var gheight = 200;

      var seconds = 12;
      var dataL1 = [], signalL1 = [];
      var nL1 = Math.round(seconds * 256 * 3 / 10);

      ret = renderEcgGraph(-1*seconds,0,1600,2600,gwidth,gheight,"ecg_signal_ch1", nL1, dataL1);
      var xL1 = ret[0],yL1 = ret[1],lineL1 = ret[2],graphL1 = ret[3],pathL1 = ret[4];

      var dataL2 = [],signalL2 = [];
      var nL2 = nL1;

      ret = renderEcgGraph(-1*seconds,0,1600,2600,gwidth,gheight,"ecg_signal_ch2", nL2, dataL2);
      var xL2 = ret[0],yL2 = ret[1],lineL2 = ret[2],graphL2 = ret[3],pathL2 = ret[4];


      d3.select(window).on('resize', onWindowResize); 

      var scrolling = false;
      var dataRR = [];
      var pvcEvents = [];
      var pvcEventIndices = [];
      var rrSamples = 300;
      var rrIndex = -1;
      var minXRR = 0;
      var maxXRR = rrSamples;
      var minYRR = 0.1
      var maxYRR = 1.9
      ret = renderRRIntervalGraph(0,rrSamples,minYRR,maxYRR,gwidth,gheight,'rr_interval_signal',rrSamples, dataRR);
      var xRR = ret[0],yRR = ret[1],lineRR = ret[2],graphRR = ret[3],pathRR = ret[4], rrXAxis = ret[5], pvcMarkerRR = ret[6];

      var poincarePoints = [], rrEven = [], rrOdd = [];
      var rrOddFlag = false, rrEvenFlag = false;
      var poincareIndex = -1, rrEvenIndex = -1, rrOddIndex = -1;

      var pWidth = 300, pHeight = 300;
      var eW = 0, eH = 0;
      var pScaling = 1;
      var SD1,SD2 = 0;

      ret = renderPoincarePlot(300,300,"poincare_plot");
      var xPP = ret[0], yPP = ret[1], graphPP = ret[2], circlesPP = ret[3], pathPP = ret[4], ellipsePP = ret[5], linePP = ret[6];


      var div = d3.select("body").append("div") 
                  .attr("class", "tooltip")       
                  .style("opacity", 0);

      var wsuri;
      if(document.location.origin == "file://"){
        wsuri = "ws:127.0.0.1:9000/ws";
      } else {
        wsuri = (document.location.protocol === "http:" ? "ws:" : "wss:") + "//" + document.location.host + "/ws";
      }

      console.log("WSURI : " + wsuri);

      var connection = new autobahn.Connection({
        url: wsuri,
        realm : "wamp-hrv"
      });

      var starts = false;

      var switchOnDeviceLink = "com.ecg.switch.on.device"
      var devicesListLink = "com.ecg.devices.list"
      var switchOffDeviceLink = "com.ecg.switch.off.device"
      var startDeviceLink = "com.ecg.start.device"
      var deviceParamsLink = "com.component.device.parameters";

      var ecgSignalLink = "";
      var ecgRRIntSignLink = "";
      var ecgPvcEventsLink = "";
      var ecgHrvFeaturesLink = "";
      var switchedOffNotificationLink = "";
      var beaconSignalLink = "";
      
     
      var device = 0;
      var switchOn = false;

      var linksSub;

      connection.open();

      connection.onopen = function( session, details){

          console.log("Connected");

          session.call(devicesListLink, []).then(
              function (res) {
                for(i = 0; i < res.length; i++){
                  
                  var text = "Switched Off"
                  if(res[i]["switched_on"]){
                      text = "Switched On";
                      switchedOnList.push(res[i]["name"]);
                  }

                  $('#device-resources').append("<option value = '" + res[i]["name"] + "'> Device # " + res[i]["name"] + " -- " + text + " </option");
                }
                $('.switchon-bt').attr('disabled',false);
              },
              function (err){
                console.log("Device Files List Request Error : ", err);
              }

          );
          
          function updatePoincarePlot(value){

             // console.log(poincareIndex + " -- " + JSON.stringify(value));
              poincarePoints.push(value);
             // console.log(JSON.stringify(poincarePoints));

             if(vis()){
               drawCirclesOnPoincarePlot();
             }
              
          }

          function manageRRPlot(){

              if(scrolling == false){

                  var winDataRR = dataRR;
                  if (rrIndex > rrSamples){
                      
                      minXRR = rrIndex - rrSamples + 1;
                      maxXRR = rrIndex;
                      xRR.domain([minXRR, maxXRR]);
                      animateXAxis(rrXAxis,xRR,0);  

                      startWinIndexRR ++;
                      winDataRR = dataRR.slice(startWinIndexRR);
                      //console.log(winDataRR.length);
                  }

                 

                  if(vis()){

                        minYRR = d3.min(winDataRR, function(d){ return d.value;});
                        maxYRR = d3.max(winDataRR, function(d){ return d.value;});

                        changeYdomain(yRR,minYRR - 0.1,maxYRR + 0.1)

                        animateLine2(pathRR,lineRR,0);

                        animateYAxis(graphRR,yRR,0);
                        

                        drawPvcMarkers();
                        
                  }
              }
              
          }

          function onReceiveMessage(args){

             if(args[0] == 2){
               $('.message').text('Disconnected');
               $('.message').css('color','red');

               $('.switchoff-bt').attr('disabled',true);

               console.log("Device " + device + " has been switched off. Every client page will reload after 10 seconds.");
               setTimeout(pageReload,5000);
               starts = false;
             } else {
                 $('.message').text('Device recording has been finished.');
                 $('.message').css('color','orange');
                 starts = false;
             }

            
          }

          
          var points = 9;
          function animateEcgSignal(){

              if(dataL1.length <= nL1){
                          xL1.domain([-nL1 + dataL1.length,dataL1.length]);
                          xL2.domain([-nL1 + dataL2.length,dataL2.length]);
                      }

              changeYdomain(yL1,d3.min(dataL1) - 50,d3.max(dataL1) + 50);
              changeYdomain(yL2,d3.min(dataL2) - 50,d3.max(dataL2) + 50);

             
              if(vis()){
                 animateYAxis(graphL1,yL1,0);
                 animateYAxis(graphL2,yL2,0);
            
                 animateLine1(pathL1,lineL1,0);
                 animateLine1(pathL2,lineL2,0);
              }

              if(dataL1.length >= nL1){
                    for (var i = 0; i < points; i++){
                        dataL1.shift();
                        dataL2.shift();
                    }
              }


          }
 
          function displayEcg(){
                  

                  if(starts && signalL1.length >= points){

                      for (var i = 0; i < points; i++){
                           dataL1.push(signalL1[0]);
                           signalL1.shift();
                           dataL2.push(signalL2[0]);
                           signalL2.shift();
                      }

                      animateEcgSignal();
                      
                  } 
          }
         
          var plot = false;

          function activateEcgReceiver(link){

                if(typeof(Worker) !== "undefined"){

                    if(typeof(w6) == "undefined"){
                        w6 = new Worker("workers/ecgReceiver.js");
                    }

                    w6.postMessage([wsuri,link]);
                   
                    w6.onmessage = function(event){

                         
                         
                         event.data[0].forEach(function(element){
                          signalL1.push(element);
                          });

                         event.data[1].forEach(function(element){
                            signalL2.push(element);
                          });
                    };    
                }
          }

          var beaconCount = 0;
           function activateBeaconReceiver(link){

                if(typeof(Worker) !== "undefined"){

                    if(typeof(w1) == "undefined"){
                        w1 = new Worker("workers/beaconReceiver.js");
                    }

                    w1.postMessage([wsuri,link]);
                   
                    w1.onmessage = function(event){ 

                      beaconCount ++;

                      if(beaconCount == 3){
                        displayEcg();
                        beaconCount = 0;
                      }

                            
                    };
                       
                }
          }

          function activateMetaDataReceiver(link){

                if(typeof(Worker) !== "undefined"){

                    if(typeof(w2) == "undefined"){
                        w2 = new Worker("workers/metaDataReceiver.js");
                    }

                    w2.postMessage([wsuri,link,device]);
                    $('#deviceserial').text(device)
                   
                    w2.onmessage = function(event){ 

                      if(vis()){
                          $('#fs').text(event.data[0] + " Hz");
                          $('#switchontime').text(event.data[1]);
                          $('#elapsedtime').text(event.data[2].replace("-",":").replace("-",":"))  
                      }
                               
                    };
                       
                }
          }

          
          function activateTachographReceiver(link){

                if(typeof(Worker) !== "undefined"){

                    if(typeof(w5) == "undefined"){
                        w5 = new Worker("workers/tachographReceiver.js");
                    }

                    w5.postMessage([wsuri,link]);
                    w5.onmessage = function(event){ 
                         
                         //console.log("RR Interval # " + event.data[2] + " -- Value : "  + event.data[0] + " ---- " + event.data[1] + " ---- " + event.data[3]);

                         if((event.data[2] % 2) != 0){
                            rrOdd.push(event.data[1]);
                            rrOddFlag = true;
                            rrOddIndex = rrIndex + 1;
                           // console.log("RR Odd Found");
                         } else if(rrOddFlag) {
                            rrEven.push(event.data[1]);
                            rrEvenFlag = true;
                            rrEvenIndex = rrIndex + 1;
                           // console.log("RR Even Found");
                         }

                          if(rrOddFlag & rrEvenFlag){
                            poincareIndex += 1
                            //console.log("Adding point to the Poincare Plot -- " + poincareIndex);

                            rrOddFlag = false;
                            rrEvenFlag = false;

                            updatePoincarePlot({'odd':rrOdd[poincareIndex],'even':rrEven[poincareIndex],'oddIndex':rrOddIndex,'evenIndex':rrEvenIndex});  
                            
                          }

                          dataRR.push({index: ++rrIndex, value: event.data[1]});
                          manageRRPlot();
                         
                    };     
                }
          }

          function activatePVCEventsReceiver(link){

                if(typeof(Worker) !== "undefined"){

                    if(typeof(w3) == "undefined"){
                        w3 = new Worker("workers/pvcEventsReceiver.js");
                    }

                    w3.postMessage([wsuri,link]);
                    w3.onmessage = function(event){ 
                         //console.log("PVC Event # " + event.data[2] + " -- Value : " + event.data[0] + " -- Index : " + event.data[1]); 
                         pvcEvents.push({counter:event.data[2],index:rrIndex - 1,value:event.data[0]})
                         pvcEventIndices.push(rrIndex - 1);
                    };
                       
                }
          }

          function activateHRVFeaturesReceiver(link){

                if(typeof(Worker) !== "undefined"){

                    if(typeof(w4) == "undefined"){
                        w4 = new Worker("workers/hrvFeaturesReceiver.js");
                    }

                    w4.postMessage([wsuri,link]);
                    w4.onmessage = function(event){ 

                          if(vis()){
                              
                               $('#hrvfeature-mean').text(d3.round(event.data[0]['mean'],3));
                               $('#hrvfeature-sd').text(d3.round(event.data[0]['stdrr'],3));
                               $('#hrvfeature-lfhf').text(d3.round(event.data[0]['LFHF'],3));
                               $('#hrvfeature-spentr').text(d3.round(event.data[0]['SPentr'],3));
                               $('#hrvfeature-df').text(d3.round(event.data[0]['DF'],3));
                               $('#hrvfeature-sdnn').text(d3.round(event.data[0]['sdnn'],3));
                               $('#hrvfeature-rmssd').text(d3.round(event.data[0]['rmssd'],3));
                               $('#hrvfeature-sd1').text(d3.round(event.data[0]['SD1'],3));
                               $('#hrvfeature-sd2').text(d3.round(event.data[0]['SD2'],3));
                               $('#hrvfeature-sd1sd2').text(d3.round(event.data[0]['SD1/SD2'],3));

                               eW = event.data[0]['SD2'] * (pWidth/4);
                               eH = event.data[0]['SD1'] * (pHeight/4); 

                               //console.log("Min : " + d3.min(rrOdd));
                               //console.log("Max : " + d3.max(rrOdd));
                               
                               drawLinesOnPoincarePlot();

                               if(d3.mean(rrEven) != "NaN"){
                                  ellipsePP.selectAll("ellipse.hrvellipse").remove();
                                  ellipsePP
                                   .append("ellipse")
                                   .attr("cx",xPP(d3.mean(rrEven)))
                                   .attr("cy",yPP(d3.mean(rrOdd)))
                                   .attr("rx",eH * pScaling)
                                   .attr("ry",eW * pScaling)
                                   .attr("transform","rotate(45," + xPP(d3.mean(rrEven)) + "," + yPP(d3.mean(rrOdd)) + ")")
                                   .attr("class","hrvellipse")   
                               }
                          }
                        
                      };
                                     
              }
          }

          function getDeviceParameters(){

              if(switchOn){

                  session.call(deviceParamsLink, [device]).then(
                       function (res) { 
                           if( res != null){
                                
                                if(vis()){
                                    $('#fs').text(res[0] + " Hz");
                                    $('#switchontime').text(res[1]);
                                    $('#elapsedtime').text(res[2].replace("-",":").replace("-",":"))  
                                } 
                           }     
                       },
                       function (err) {
                         console.log("GetDeviceParameters Request Error : ",err);  
                       }
                 );
              }  

          }

          function onBeaconReceive(){
               
             // console.log("Beacon Received : ----- " + (new Date().getTime()))
             
               beaconCount ++;

              if(beaconCount == 3){
                displayEcg();
                beaconCount = 0;
              }

              //console.log(signalL1.length);
          }
        
          function onReceiveEcg(args){

              //console.log("Chunk Received : ----- " + args[2]);

              args[0].forEach(function(element){
                    signalL1.push(element);
              });

              args[1].forEach(function(element){
                    signalL2.push(element);
              });

             // console.log(signalL1.length);
          }

          var startWinIndexRR = -1;
          function onReceiveRRIntSignal(args){

              //console.log("RR Interval # " + args[2] + " -- Value : "  + args[0] + " ---- " + args[1] + " ---- " + args[3]);

               if((args[2] % 2) != 0){
                  rrOdd.push(args[1]);
                  rrOddFlag = true;
                  rrOddIndex = rrIndex + 1;
                 // console.log("RR Odd Found");
               } else if(rrOddFlag) {
                  rrEven.push(args[1]);
                  rrEvenFlag = true;
                  rrEvenIndex = rrIndex + 1;
                 // console.log("RR Even Found");
               }

                if(rrOddFlag & rrEvenFlag){
                  poincareIndex += 1
                  //console.log("Adding point to the Poincare Plot -- " + poincareIndex);

                  rrOddFlag = false;
                  rrEvenFlag = false;

                  updatePoincarePlot({'odd':rrOdd[poincareIndex],'even':rrEven[poincareIndex],'oddIndex':rrOddIndex,'evenIndex':rrEvenIndex});  

                  
                } 

                dataRR.push({index: ++rrIndex, value: args[1]});
                manageRRPlot();

                
          }

          function onReceivePvcEvents(args){

              // console.log("PVC Event # " + args[2] + " -- Value : " + args[0] + " -- Index : " + args[1]); 
              pvcEvents.push({counter:args[2],index:rrIndex - 1,value:args[0]})
              pvcEventIndices.push(rrIndex - 1);

          }

          function updateHrvFeaturesTable(args){

                 $('#hrvfeature-mean').text(d3.round(args['mean'],3));
                 $('#hrvfeature-sd').text(d3.round(args['stdrr'],3));
                 $('#hrvfeature-lfhf').text(d3.round(args['LFHF'],3));
                 $('#hrvfeature-spentr').text(d3.round(args['SPentr'],3));
                 $('#hrvfeature-df').text(d3.round(args['DF'],3));
                 $('#hrvfeature-sdnn').text(d3.round(args['sdnn'],3));
                 $('#hrvfeature-rmssd').text(d3.round(args['rmssd'],3));
                 $('#hrvfeature-sd1').text(d3.round(args['SD1'],3));
                 $('#hrvfeature-sd2').text(d3.round(args['SD2'],3));
                 $('#hrvfeature-sd1sd2').text(d3.round(args['SD1/SD2'],3));

                 eW = args['SD2'] * (pWidth/4);
                 eH = args['SD1'] * (pHeight/4); 
                 SD1 = args['SD1'];
                 SD2 = args['SD2'];
          }

          function onReceiveHrvFeatures(args){

              if(vis()){
                  
                   updateHrvFeaturesTable(args[0]);

                   //console.log("Min : " + d3.min(rrOdd));
                   //console.log("Max : " + d3.max(rrOdd));
                   
                   drawLinesOnPoincarePlot();

                   if(d3.mean(rrEven) != "NaN"){
                      ellipsePP.selectAll("ellipse.hrvellipse").remove();
                      ellipsePP
                       .append("ellipse")
                       .attr("cx",xPP(d3.mean(rrEven)))
                       .attr("cy",yPP(d3.mean(rrOdd)))
                       .attr("rx",eH * pScaling)
                       .attr("ry",eW * pScaling)
                       .attr("transform","rotate(45," + xPP(d3.mean(rrEven)) + "," + yPP(d3.mean(rrOdd)) + ")")
                       .attr("class","hrvellipse")   
                   }
              }
          }
          

          function activateSubscriptions(){

            session.subscribe(ecgSignalLink ,onReceiveEcg).then(
                function(sub){
                  console.log('Subscribed to ECG Signal');   
                },
                function (err){
                  console.log('Failed to Subscribe to ECG Signal',err);
              });
            

             session.subscribe(ecgRRIntSignLink ,onReceiveRRIntSignal).then(
                  function(sub){
                    console.log('Subscribed to RR interval Signal');  
                  },
                  function (err){
                    console.log('Failed to Subscribe to RR Interval Signal',err);
                });

            // activateTachographReceiver(ecgRRIntSignLink);
              
              
            session.subscribe(ecgPvcEventsLink ,onReceivePvcEvents).then(
                function(sub){
                  console.log('Subscribed to ECG PVC Events');  
                },
                function (err){
                  console.log('Failed to Subscribe to ECG PVC Events',err);
              }); 

           //  activatePVCEventsReceiver(ecgPvcEventsLink);
             

             session.subscribe(ecgHrvFeaturesLink ,onReceiveHrvFeatures).then(
                function(sub){
                  console.log('Subscribed to ECG HRV Features');  
                },
                function (err){
                  console.log('Failed to Subscribe to ECG HRV Features',err);
              }); 

           //  activateHRVFeaturesReceiver(ecgHrvFeaturesLink);

               
              session.subscribe(controllerMessagesLink ,onReceiveMessage).then(
                function(sub){
                  console.log('Subscribed to Messsages From Controller.'); 
                },
                function (err){
                  console.log('Failed to Subscribe to Messsages From Controller.',err);
              });
               
          }


          function loadSessionData(data){

             for (i = 0; i < data['rr'][0].length; i++){
                dataRR.push({index:i,value:data['rr'][1][i]});
                rrIndex++;   

                if(i % 2 == 0){
                    rrOdd.push(data['rr'][1][i]);
                    rrOddFlag = true;
                    rrOddIndex = rrIndex;
                }  else {
                    rrEven.push(data['rr'][1][i]);
                    rrEvenFlag = true;
                    rrEvenIndex = rrIndex;
                }
                if(rrEvenFlag && rrOddFlag){

                   rrEvenFlag = false;
                   rrOddFlag = false;
                   poincareIndex += 1;
                   poincarePoints.push({'odd':rrOdd[poincareIndex],'even':rrEven[poincareIndex],'oddIndex':rrOddIndex,'evenIndex':rrEvenIndex})
                }
             }

             for( i = 0; i < data['pvc'][0].length; i++){
                pvcEvents.push({counter:i+1,index:data['pvc'][1][i] - 1,value:data['pvc'][0][i]})
                pvcEventIndices.push(data['pvc'][1][i] - 1);
             }

             drawCirclesOnPoincarePlot(); 
             manageRRPlot();

             if(typeof(data['features']) != "undefined"){

                 updateHrvFeaturesTable(data['features']);  
                 
                 drawLinesOnPoincarePlot();

                 if(d3.mean(rrEven) != "NaN"){
                      ellipsePP.selectAll("ellipse.hrvellipse").remove();
                      ellipsePP
                       .append("ellipse")
                       .attr("cx",xPP(d3.mean(rrEven)))
                       .attr("cy",yPP(d3.mean(rrOdd)))
                       .attr("rx",eH * pScaling)
                       .attr("ry",eW * pScaling)
                       .attr("transform","rotate(45," + xPP(d3.mean(rrEven)) + "," + yPP(d3.mean(rrOdd)) + ")")
                       .attr("class","hrvellipse")   
                 }
             }

             if(data["ecg"][0].length > 0){
                  for(var i = 0; i < data["ecg"][0].length ; i++){
                      dataL1.push(data["ecg"][0][i]);
                      dataL2.push(data["ecg"][1][i]);
                  }

                  animateEcgSignal();
             } 

             
          }

        
          function onReceiveLinks(args){

              $('#device-resources option:selected').text('Device # ' + device + ' -- Connected');
              var config = args[0];
              console.log(JSON.stringify(config));

              ecgSignalLink = config[0][0];
              ecgRRIntSignLink = config[0][2];
              ecgPvcEventsLink = config[0][3];
              ecgHrvFeaturesLink = config[0][4];
              controllerMessagesLink = config[5];
              beaconSignalLink = config[3];

              if(config[1] == true){
                
                 session.call(config[2], [device]).then(
                       function (res) { 
                         console.log("Session Data retreive Request Successful.");
                        // console.log(JSON.stringify(res));  
                         loadSessionData(res);
                         switchOn = true; 

                         if(config[4] == false){
                            $('.start-bt').attr('disabled',false);
                         } else {
                            starts = true;
                            activateSubscriptions();
                         }
                       },
                       function (err) {
                         console.log("Session Data retreive Request Error : ",err);  
                       }
                   );

                 $('.switchoff-bt').attr('disabled',false);

              } else {

                   
                   $('.switchoff-bt').attr('disabled',false);
                   $('.start-bt').attr('disabled',false);
                    activateSubscriptions();
              }

              if(config[6] == false){
                $('.message').text('Connected to the Device.')
                $('.message').css('color','green');
              } else {
                $('.message').text('Device Recording has been Finished.')
                $('.message').css('color','orange');
              }
              
              $('#deviceserial').text(device);
              setInterval(getDeviceParameters,1000);

              session.unsubscribe(linksSub).then(
               function(gone) {
                  console.log("Unsubscribed from the Links List");
               },
               function(error) {
                  console.log("Unsubscribe from the Links List Failed", error);
               }
              );
             
          }

          $('.switchon-bt').click(function(){
         
               device = $('#device-resources').val();
               if(device.length > 0){

                linkslist = 'com.client.links.' + device;

                $('.message').show();
                $('.message').text('Connecting to the Device, Please wait a moment..');
                $('.message').css('color','grey');

                $('.switchon-bt').attr('disabled',true);
                $('#device-resources').attr('disabled',true);

               session.subscribe(linkslist,onReceiveLinks).then(
                function(sub){
                  console.log('Subscribed to Links List from controller'); 
                  linksSub = sub;
                },
                function (err){
                  console.log('Failed to Subscribe to Links List from controller',err);
                });
                
               session.call(switchOnDeviceLink, [device]).then(
                       function (res) { 
                         console.log("Device Switch On Request Successful. Device ID : ",res);  
                         switchOn = true; 
                         activateBeaconReceiver("com.ecg.client.beacon")
                         
                       },
                       function (err) {
                         console.log("Device Switch On Request Error : ",err);  
                       }
                   );
                 } else {
                  $('.message').show();
                  $('.message').text('Please Select any Device.');
                  $('.message').css('color','red');
                 }
       
            });


           function pageReload(){
              location.reload()
           }


           $('.switchoff-bt').click(function(){

                  session.call(switchOffDeviceLink, [device]).then(
                       function (res) { 
                         
                         console.log("Device Switch Off Request Successful. Status : ",res);   

                         $('.message').text('Disconnected');
                         $('.message').css('color','red');
                         $('.switchoff-bt').attr('disabled',true);

                         starts = false;
                         switchOn = false;

                       },
                       function (err) {
                         console.log("Device Switch Off Request Error : ",err);  
                       }
                  );
           });

           $('.start-bt').click(function(){

                  
                  starts = true;

                  session.call(startDeviceLink, [device]).then(
                       function (res) { 
                         
                         $('#device-resources option:selected').text('Device # ' + device + ' -- Streaming');
                         $('.message').text('Streaming ECG.'); 
                         $('.start-bt').attr('disabled',true);

                       },
                       function (err) {
                         console.log("Device Start Request Error : ",err);  
                       }
                  );
           });




           

      
      };


    // Do animations only if browser window is active.

    var vis = (function(){
    var stateKey, eventKey, keys = {
        hidden: "visibilitychange",
        webkitHidden: "webkitvisibilitychange",
        mozHidden: "mozvisibilitychange",
        msHidden: "msvisibilitychange"
    };
    for (stateKey in keys) {
        if (stateKey in document) {
            eventKey = keys[stateKey];
            break;
        }
    }
    return function(c) {
        if (c) document.addEventListener(eventKey, c);
        return !document[stateKey];
    }
    })();
  

   });