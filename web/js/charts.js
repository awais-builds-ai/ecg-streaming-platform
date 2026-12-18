

function renderEcgGraph(minX,maxX,minY,maxY,w,h, graphId, windowSize, data){

		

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
	        .x(function(d, i) { return x(i);    })
	        .y(function(d, i) { return y(d);   });

	    var chX = 50;
	    var chY = 10;
	  
	    var graph = d3.select('#' + graphId)
	    			.append("g")
			  		.attr("transform", "translate(" + chX + "," + chY + ")");

	   
	    graph.append("defs").append("clipPath")
			    .attr("id", "clip")
			    .append("rect")
			    .attr("width", width)
			    .attr("height", height);

	    graph.append("g")
			    .attr("class", "x axis")
			    .attr("transform", "translate(10," + (height + 10) + ")")
			    .call(d3.svg.axis().scale(x).orient("bottom").ticks(12)); 

	    graph.append("g")
	       		.attr("class", "grid")
	       		.attr("transform", "translate(10," + height + ")")
	       		.call(d3.svg.axis().scale(x).orient("bottom").ticks(12)
		            .tickSize(-height, 0, 0)
		            .tickFormat("")
	        	)

	    x.domain([-windowSize,0]);

        graph.append("text")
         	 	  .attr("class","xlabel")
		       	  .attr("transform", "translate(" + (width / 2) + " ," + (height + margin.bottom + 25) + ")")
		       	  .style("text-anchor", "middle")
		          .text("Time (seconds)");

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
						 

		var path = graph.append("g")
		            .attr("clip-path", "url(#clip)")
		            .attr("transform","translate(10,0)")
		            .append("path")
		            .data([data])
		            .attr("class", "line")
		            .style("stroke","blue")
		            .attr("d", line);

		return [x,y,line,graph,path];
	   
	}

	  function animateYAxis(graph,y,dur){

	      graph.selectAll(".y.axis")
	           .transition()
	           .duration(dur)
	           .ease("linear")
	           .call(d3.svg.axis().scale(y).orient("left").ticks(5));
	  }

	  function changeYdomain(y,minY,maxY){

	  	  y.domain([minY,maxY]);

	  }

	  function animateLine1(path,line,dur){

	  	  path.attr("d", line)
            .attr("transform", null)
            .transition()
            .duration(dur)
            .ease("linear")
            .attr("transform", "translate(" + (-0.9722222222222222 * 3) + ",0)")

            
	  }

	  function animateLine2(path,line,dur){

	  	    path
                .attr("d", line)
                .transition()
                .duration(dur)
                .ease("linear")
	  }

	  function animateXAxis(xAxis,x,dur){

	  	  xAxis.transition()
               .duration(dur)
               .ease("linear")
               .call(d3.svg.axis().scale(x).orient("bottom").ticks(10));
	  }
