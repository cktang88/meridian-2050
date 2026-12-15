# The Sun Gate · movement studies

## Measured motion

I reconstructed the joint positions in the Carnegie Mellon Graphics Lab BVH files at 120 samples per second, omitting the initial calibration pose. I measured forward travel on the horizontal hip path and scaled thigh plus shin to 0.888 m for comparison. Timing and heights below are approximate. The animation uses new keys fitted to those observations and adjusted to the proportions of the cast.

| Performance | What reads on screen |
|---|---|
| [02_01 · walk](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/002/02_01.bvh) | The same foot lands again after about 130 samples, or 1.08 seconds and 1.36 m. The pelvis sinks slightly after contact. It rises 3 cm as weight passes over that foot. The trailing ankle rises about 15 cm near 70% of the cycle. |
| [02_03 · run](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/002/02_03.bvh) | A stride lasts about 90 samples, or 0.75 seconds and 2.04 m. Hips compress for about 0.08 seconds after contact and rebound by 10 cm. The recovering ankle lifts nearly 30 cm. Shoulder and hand direction reverse earlier than in the walk. |

In the [Lexington reenactment](https://archive.org/details/lmtvma-Reenactment_of_the_Battle_of_Lexington_Highlights) at 2:08 the white gaiters make each separate landing visible even as the line moves together. At 3:29 the runners separate into small groups in the haze. In [Rhmaster’s Villa Borg procession](https://commons.wikimedia.org/wiki/File:Villa-borg-2011-legionaere.ogv) the frontal approach and the profile at 1:32 show how little the crest tips even as it rises and falls. In [CvZ’s moving group](https://commons.wikimedia.org/wiki/File:Testudo_moving.webm) at 0:01–0:17 the silhouette stays broad while individual feet vary in timing. These clips are observational references. No frames or audio are included.

## Rig notes

`src/mocap.hpp` uses actor-local metres, +X forward, +Y up, +Z the first foot. At phase zero this foot lands. At π the other lands and at 2π the actor has travelled one stride. Default strides are 1.34 m walking and 2.09 m running. A cast member with a longer run can use 2.40 m.

```cpp
const float p = mocap::phase(distanceTravelled / actorScale, stride) + phaseOffset;
const auto gait = mocap::sample(p, running, stride);
const auto nearLeg = gait.leg(+1);
```

Keep the phase offset constant for each performer. Use accumulated distance along the path, including acceleration. The ankle moves backwards by exactly the root’s advance during the first 50% of the walk cycle and the first 25% of the run cycle. This holds the foot in place on a straight level path. Turns and transitions need a separate contact check. A two-link solve places the knee between hip and ankle. The reference ankle sits 0.128 m above the floor. Adapt the boot offset for other footwear.

The hip centre and leg points are absolute local positions. `swing` is positive when the +Z arm travels forward. Chest rotations in radians are `-lean` around Z, `yaw` around Y and `roll` around X. Positive foot pitch around Z lifts the toes. For a mirrored actor reverse X positions, pitch, lean and yaw. Give a stopped actor a resting pose.

A numerical check sampled 10,000 points per cycle at 1.34 m walking and 1.81, 2.09 and 2.40 m running. The largest hip-to-ankle distance was 0.8852 m against 0.908 m reach. Local stance drift plus straight-line translation was below 0.000001 m with the reference boot. This checks the isolated rig. Inspect the final costume and camera motion separately.

## Staged falls and recovery

The following are timing references for animation. The floor height differs between captures, so use relative changes.

- In [90_18 · rug pull](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/090/90_18.bvh) the hand reaches its low point first. From sample 72 at intervals of 0.10 seconds, the fraction of total hip drop is approximately 0, .06, .21, .43, .78, 1, .93, .89. The head keeps moving after the hips. In [90_16](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/090/90_16.bvh) hand and hip lows are again about 0.10 seconds apart.
- In [22_12 · stumble](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/022/22_12.bvh) the hips regain about 33 cm in 0.8 seconds. In [13_06 · seated performance](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/013/13_06.bvh) the final rise from the stool takes about one second.
- In [23_03 · kneeling to comfort someone](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/023/23_03.bvh) the pelvis descends about 46 cm over 1.8 seconds. Then the head lifts slightly. Use the slower timing for the child’s scene so the change of eye line is visible.

## Credit and permissions

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

Bruce Hahne’s [BVH conversion notes and usage rights](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt#L168-L185) confirm worldwide research and commercial use. The conversion imposes no additional restrictions. See the [performance index](https://github.com/una-dinosauria/cmu-mocap/blob/master/cmu-mocap-index-text.txt). The renderer requires no external BVH files.
