# srt

simple url shortener inspired by `https://s.rum.sh`

## Usage

URL shorten

```
curl -X POST -d '<URL>' https://srt.noobdy.com
```

temporary file upload (<20MB)

```
curl -F 'file=@<absolute-file-path>' https://srt.noobdy.com
```

the generated urls and the uploaded files will be valid for 1 day
