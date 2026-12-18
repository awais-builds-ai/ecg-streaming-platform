
self.importScripts('../js/autobahn.min.js');

self.onmessage = function(msg){

	var connection = new autobahn.Connection({
		        url: msg.data[0],
		        realm : "wamp-hrv"
		       });

	connection.open();
	connection.onopen = function(session,details){
		 console.log("(ECG Receiver) connected."); 

		 function onReceive(args){
              postMessage(args);
		 }

		 session.subscribe(msg.data[1] ,onReceive).then(
            function(sub){
              console.log('(ECG Receiver) Subscribed to ECG Signal');  
            },
            function (err){
              console.log('(ECG Receiver) Failed to Subscribe to Signal',err);
          });
			 	 
	}    
}
