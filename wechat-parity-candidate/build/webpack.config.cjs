const path = require('path');
const webpack = require('webpack');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const MpPlugin = require('mp-webpack-plugin');
const root = path.resolve(__dirname, '..');
module.exports = {
 mode: 'production', target: 'web',
 entry: { index: path.join(root, 'adapter/index.jsx') },
 output: { path: path.join(root, 'dist/common'), clean:true, filename: '[name].js', library: 'createApp', libraryExport: 'default', libraryTarget: 'window', publicPath: '/common/' },
 optimization: { runtimeChunk: false, minimize: false, splitChunks: { chunks: 'all', minSize: 1000, cacheGroups: { vendors: {test: /[\\/]node_modules[\\/]/, name: 'vendors', priority: -10} } } },
 module: { rules: [
  {test:/App\.jsx$/,enforce:'pre',use:path.join(__dirname,'native-app-loader.cjs')},
  {test: /\.css$/, use: [MiniCssExtractPlugin.loader, {loader:'css-loader',options:{url:true}},path.join(__dirname,'native-css-loader.cjs')]},
  {test: /\.jsx?$/, exclude:/node_modules/, use:{loader:'babel-loader', options:{presets:[['@babel/preset-env',{targets:{chrome:'80'}}], '@babel/preset-react']}}},
  {test:/\.(png|jpe?g|gif)$/, type:'javascript/auto', use:path.join(__dirname,'native-image-loader.cjs')},
  {test:/\.svg$/,type:'asset/inline'}
 ]},
 resolve: {extensions:['.js','.jsx','.json'], modules:[path.join(root,'node_modules'),path.join(root,'../node_modules'),'node_modules']},
 plugins: [
  new webpack.NormalModuleReplacementPlugin(/apiConfig\.js$/, path.join(root,'adapter/apiConfig.js')),
  new webpack.DefinePlugin({'process.env.isMiniprogram':'true','Audio':'window.Audio','URLSearchParams':'window.URLSearchParams'}),
  new MiniCssExtractPlugin({filename:'[name].wxss'}),
  new MpPlugin({
   origin:'https://miniprogram.default',entry:'/',router:{index:['/']},redirect:{notFound:'error',accessDenied:'error'},
   generate:{autoBuildNpm:'npm'},
   app:{navigationBarTitleText:'云边手账',navigationBarBackgroundColor:'#dff7f8',backgroundColor:'#dff7f8'},
   // Native WeChat menu sharing is independent of the in-app sharing-letter module.
   global:{share:true,shareTimeline:true,windowScroll:false},
   projectConfig:{miniprogramRoot:'./',libVersion:'3.4.0',projectname:'ruanruan-parity-candidate',appid:'wx14cb84c53911d50e',setting:{urlCheck:true,es6:true}},
  })
 ]
};
