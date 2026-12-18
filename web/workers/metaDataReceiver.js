
self.importScripts('../js/autobahn.min.js');

self.onmessage = function(msg){

	var connection = new autobahn.Connection({
		        url: msg.data[0],
		        realm : "wamp-hrv"
		       });

	connection.open();
	connection.onopen = function(session,details){
		 console.log("(MetaData Receiver) connected."); 


		 function getDeviceParameters(){
			 	
			 	session.call("wamp.registration.match", [msg.data[1]]).then(
			 	function(res){
	                if(res != null){
	                	
	                	session.call(msg.data[1], [msg.data[2]]).then(
	                     function (res) { 
	                     	   if( res != null){
                     	   			postMessage([res[0],res[1],res[2]]);     
	                     	   }     
	                     },
	                     function (err) {
	                       console.log("(MetaData Receiver) GetDeviceParameters Request Error : ",err);  
	                     }
	         			);
	                }
			 	},
			 	function(err){
			 		console.log(err);
			 	}
			 );

		 }

		 setInterval(getDeviceParameters,1000);
			 	 
	}    
}
