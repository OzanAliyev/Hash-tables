class HashTable:
    """Hash table using chaining: each bucket is a list of (key, value) pairs."""
    def __init__(self,size=7,max_load=0.75):
        self.size=size
        self.max_load=max_load
        self.count=0
        self.buckets=[[] for _ in range(size)]

    def _hash(self,key):
        # Sum of character codes, folded into the table with modulo.
        return sum(ord(c) for c in key)%self.size

    def put(self,key,value):
        bucket=self.buckets[self._hash(key)]
        for i,(k,_) in enumerate(bucket):
            if k==key:   # key exists: update value
                bucket[i]=(key,value)
                return
        bucket.append((key,value))  # new key (collision = same bucket)
        self.count+=1
        if self.count/self.size>self.max_load:
            self._resize()

    def get(self,key):
        for k,v in self.buckets[self._hash(key)]:
            if k==key:
                return v
        raise KeyError(key)

    def _resize(self):
        old=[pair for b in self.buckets for pair in b]
        self.size=self.size * 2 + 1    # grow, then rehash every key
        self.buckets=[[] for _ in range(self.size)]
        self.count=0
        for k,v in old:
            self.put(k,v)

if __name__ == "__main__":
    t=HashTable()
    for i,w in enumerate(["cat","dog","bat","rat","owl","fox"],1):
        t.put(w,i)
    print(f"size={t.size} count={t.count}")
    print("fox's place ",t.get("fox"))
    for i,b in enumerate(t.buckets):
        if b:
            print(i,b)
