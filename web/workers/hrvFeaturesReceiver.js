
self.importScripts('../js/autobahn.min.js');

self.onmessage = function(msg){

	var connection = new autobahn.Connection({
		        url: msg.data[0],
		        realm : "wamp-hrv"
		       });

	connection.open();
	connection.onopen = function(session,details){
		 console.log("(HRV Features Receiver) connected."); 

		 function onReceive(args){
              postMessage(args);
		 }

		 session.subscribe(msg.data[1] ,onReceive).then(
            function(sub){
              console.log('(HRV Features Receiver) Subscribed to ECG HRV Features');  
            },
            function (err){
              console.log('(HRV Features Receiver) Failed to Subscribe to ECG HRV Features',err);
          });
			 	 
	}    
}
