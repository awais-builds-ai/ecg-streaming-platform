
self.importScripts('../js/autobahn.min.js');

self.onmessage = function(msg){

	var connection = new autobahn.Connection({
		        url: msg.data[0],
		        realm : "wamp-hrv"
		       });

	connection.open();
	connection.onopen = function(session,details){
		 console.log("(Beacon Receiver) connected."); 

		 function onBeaconReceive(args){
		   // console.log("Beacon Serial # " + args[0]);
		 	postMessage(args[0]); 	
		 }
		 
		 session.subscribe(msg.data[1] ,onBeaconReceive).then(
                function(sub){
                  console.log('(Beacon Receiver) Subscribed to Beacon Signal');   
                },
	        function (err){
	          console.log('(Beacon Receiver) Failed to Subscribe to Beacon Signal',err);
	      });
		 
	}
    
}
