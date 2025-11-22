const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  entry: {
    background: './extension/src/background/background.js',
    content: './extension/src/content/content.js',
    popup: './extension/src/popup/popup.jsx',
    blocked: './extension/src/blocked/blocked.jsx'
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-react']
          }
        }
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './extension/src/popup/popup.html',
      filename: 'popup.html',
      chunks: ['popup']
    }),
    new HtmlWebpackPlugin({
      template: './extension/src/blocked/blocked.html',
      filename: 'blocked.html',
      chunks: ['blocked']
    }),
    new CopyWebpackPlugin({
      patterns: [
        { from: 'extension/manifest.json', to: 'manifest.json' },
        { from: 'extension/src/assets', to: 'assets', noErrorOnMissing: true },
        { from: 'ml-model/model.onnx', to: 'model.onnx', noErrorOnMissing: true },
        { from: 'extension/rules.json', to: 'rules.json', noErrorOnMissing: true }
      ]
    })
  ],
  resolve: {
    extensions: ['.js', '.jsx']
  }
};
