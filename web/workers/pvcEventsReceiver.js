
self.importScripts('../js/autobahn.min.js');

self.onmessage = function(msg){

	var connection = new autobahn.Connection({
		        url: msg.data[0],
		        realm : "wamp-hrv"
		       });

	connection.open();
	connection.onopen = function(session,details){
		 console.log("(PVC Events Receiver) connected."); 

		 function onReceive(args){
              postMessage(args);
		 }

		 session.subscribe(msg.data[1] ,onReceive).then(
            function(sub){
              console.log('(PVC Events Receiver) Subscribed to ECG PVC Events');  
            },
            function (err){
              console.log('(PVC Events Receiver) Failed to Subscribe to ECG PVC Events',err);
          });
			 	 
	}    
}
