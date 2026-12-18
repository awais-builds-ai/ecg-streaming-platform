
function RingBuffer(l,xPoints){
  this._capacity = l;
	this._buf = new Array(l).fill(0);
  this._x = xPoints;
	this._pos = 0;
	this._full = false;
  this._graph = [];
}

RingBuffer.prototype.capacity = function() {
  return this._capacity;
};

RingBuffer.prototype.append = function(element){
  
   this._buf[this._pos] = element;
   if (!((this._pos + 1) % this._capacity) && !(this._full)){
   	 	this._full = true;
   }
   this._pos = (this._pos + 1) % this._capacity;
}

RingBuffer.prototype.readBuf = function(){
    
    this._graph = [];
    for (var i = 0; i < this._capacity; i++){
         this._graph.push({time:this._x[i], value:this.getOne(i)});
    }
    return this._graph;
}


RingBuffer.prototype.getOne = function(index){
	if(this._full){
		return this._buf[ (this._pos + index) % this._capacity];
	}
	return this._buf[index];
}


