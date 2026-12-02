// kbone root styles live on its body node inside a custom component.
module.exports=function(source){return source.replace(/:root/g,'body').replace(/(\d)dvh\b/g,'$1vh')};
