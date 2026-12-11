# 退勤GO

出勤時刻を入力すると退勤時刻を自動計算してくれるWebアプリ。<br>
フレックスな皆さんの退勤をサポートします。

- 👉 https://taikin.hirokiwa.com

<img src="https://github.com/user-attachments/assets/a9085847-d045-4ab6-beac-87b6eecaf97d" width="800px" alt="退勤GOのスクリーンショット"/>

## URLパラメータ

URLパラメータで初期値を渡すと、自動で入力された状態で開きます。各パラメータは個別に任意で、不正な値はそのパラメータだけ無視されます。

| パラメータ | 意味 | 形式 | 例 |
| --- | --- | --- | --- |
| `s` | 出勤時刻 | 4桁のHHMM形式、または `now`（現在時刻） | `s=0835` / `s=now` |
| `w` | 勤務時間（時間） | 数値（`t` もエイリアスとして可） | `w=7.5` |
| `r` | 休憩時間（時間） | 数値 | `r=1` |

例: https://taikin.hirokiwa.com/?s=now&w=7.5&r=1
